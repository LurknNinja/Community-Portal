"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ThumbsUp,
  MessageCircle,
  Eye,
  Flag,
  Send,
  Lock,
  Pin,
  MoreVertical,
  Trash2,
} from "lucide-react";
import { doc, getDoc, updateDoc, increment } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { COLLECTIONS } from "@/lib/constants";
import { getComments, createComment, createReport, checkRateLimit, votePost } from "@/lib/firestore";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { formatDate, formatRelativeTime, getInitials } from "@/lib/utils";
import { REPORT_REASONS } from "@/lib/constants";
import type { ForumPost, Comment } from "@/lib/types";
import { toast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

export default function ForumPostPage() {
  const { id } = useParams<{ id: string }>();
  const { user, isModerator } = useAuth();
  const router = useRouter();
  const [post, setPost] = useState<ForumPost | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportDetails, setReportDetails] = useState("");
  const [reportDialogOpen, setReportDialogOpen] = useState(false);

  useEffect(() => {
    if (!id) return;
    Promise.all([
      getDoc(doc(db, COLLECTIONS.FORUM_POSTS, id)),
      getComments(id, "forum"),
    ]).then(([postSnap, commentsData]) => {
      if (postSnap.exists()) {
        const postData = { id: postSnap.id, ...postSnap.data() } as ForumPost;
        setPost(postData);
        // Increment view count
        updateDoc(postSnap.ref, { viewCount: increment(1) }).catch(() => {});
      }
      setComments(commentsData);
    }).catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !commentText.trim() || !post) return;

    if (post.locked) {
      toast({ title: "This post is locked", variant: "destructive" });
      return;
    }

    setSubmittingComment(true);
    try {
      const { allowed } = await checkRateLimit(user.uid, "comment");
      if (!allowed) {
        toast({ title: "You're commenting too fast. Slow down!", variant: "destructive" });
        return;
      }

      await createComment({
        postId: post.id,
        postType: "forum",
        content: commentText.trim(),
        authorId: user.uid,
        authorName: user.displayName || "Community Member",
        authorPhotoURL: user.photoURL,
        status: "approved",
      });

      setCommentText("");
      // Refetch comments
      const updatedComments = await getComments(post.id, "forum");
      setComments(updatedComments);
      setPost((prev) => prev ? { ...prev, commentCount: prev.commentCount + 1 } : null);
      toast({ title: "Comment posted!", variant: "success" });
    } catch {
      toast({ title: "Failed to post comment", variant: "destructive" });
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !reportReason || !post) return;

    try {
      await createReport({
        reporterId: user.uid,
        reporterName: user.displayName || "Anonymous",
        targetId: post.id,
        targetType: "forum_post",
        reason: reportReason,
        details: reportDetails.trim() || undefined,
        status: "pending",
      });

      toast({ title: "Report submitted. Thank you!", variant: "success" });
      setReportDialogOpen(false);
      setReportReason("");
      setReportDetails("");
    } catch {
      toast({ title: "Failed to submit report", variant: "destructive" });
    }
  };

  const handleVote = async (type: "up" | "down") => {
    if (!user || !post) return;
    const hasVoted = type === "up" ? post.upvotes.includes(user.uid) : post.downvotes.includes(user.uid);
    await votePost(post.id, user.uid, type, hasVoted);
    setPost((prev) => {
      if (!prev) return null;
      const upvotes = type === "up"
        ? hasVoted ? prev.upvotes.filter((id) => id !== user.uid) : [...prev.upvotes, user.uid]
        : prev.upvotes;
      const downvotes = type === "down"
        ? hasVoted ? prev.downvotes.filter((id) => id !== user.uid) : [...prev.downvotes, user.uid]
        : prev.downvotes;
      return { ...prev, upvotes, downvotes };
    });
  };

  const handleModeratePost = async (action: "pin" | "lock" | "delete") => {
    if (!post || !isModerator) return;
    try {
      if (action === "delete") {
        await updateDoc(doc(db, COLLECTIONS.FORUM_POSTS, post.id), { status: "rejected" });
        toast({ title: "Post removed", variant: "success" });
        router.push("/forum");
        return;
      }
      const updates = action === "pin" ? { pinned: !post.pinned } : { locked: !post.locked };
      await updateDoc(doc(db, COLLECTIONS.FORUM_POSTS, post.id), updates);
      setPost((prev) => prev ? { ...prev, ...updates } : null);
      toast({ title: `Post ${action}ned!`, variant: "success" });
    } catch {
      toast({ title: "Action failed", variant: "destructive" });
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto space-y-4">
        <div className="h-8 w-3/4 bg-gray-200 animate-pulse rounded" />
        <div className="h-48 bg-gray-200 animate-pulse rounded-lg" />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="text-center py-16">
        <p className="text-muted-foreground">Post not found.</p>
        <Button asChild className="mt-4"><Link href="/forum">Back to Forum</Link></Button>
      </div>
    );
  }

  const score = post.upvotes.length - post.downvotes.length;
  const hasUpvoted = user ? post.upvotes.includes(user.uid) : false;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Back */}
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/forum"><ArrowLeft className="h-4 w-4 mr-1" /> Back to Forum</Link>
      </Button>

      {/* Post */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-start gap-4">
            {/* Voting */}
            <div className="flex flex-col items-center gap-1 shrink-0 pt-1">
              <button
                onClick={() => handleVote("up")}
                className={`p-1.5 rounded transition-colors ${hasUpvoted ? "text-primary bg-primary/10" : "text-muted-foreground hover:text-primary hover:bg-primary/10"}`}
              >
                <ThumbsUp className="h-5 w-5" />
              </button>
              <span className="font-bold text-lg">{score}</span>
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  {post.pinned && (
                    <Badge variant="default" className="text-xs">
                      <Pin className="h-3 w-3 mr-1" />Pinned
                    </Badge>
                  )}
                  {post.locked && (
                    <Badge variant="secondary" className="text-xs">
                      <Lock className="h-3 w-3 mr-1" />Locked
                    </Badge>
                  )}
                  <Badge variant="outline" className="text-xs capitalize">{post.category}</Badge>
                  {post.tags.map((tag) => (
                    <Badge key={tag} variant="outline" className="text-xs">{tag}</Badge>
                  ))}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {user && (
                    <Dialog open={reportDialogOpen} onOpenChange={setReportDialogOpen}>
                      <DialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <Flag className="h-4 w-4" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Report Post</DialogTitle>
                        </DialogHeader>
                        <form onSubmit={handleReport} className="space-y-4">
                          <div className="space-y-1">
                            <Label>Reason *</Label>
                            <Select value={reportReason} onValueChange={setReportReason}>
                              <SelectTrigger>
                                <SelectValue placeholder="Select a reason" />
                              </SelectTrigger>
                              <SelectContent>
                                {REPORT_REASONS.map((r) => (
                                  <SelectItem key={r} value={r}>{r}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1">
                            <Label htmlFor="reportDetails">Additional Details (optional)</Label>
                            <Textarea
                              id="reportDetails"
                              placeholder="Any additional context..."
                              value={reportDetails}
                              onChange={(e) => setReportDetails(e.target.value)}
                              rows={3}
                            />
                          </div>
                          <div className="flex gap-2">
                            <Button type="submit" disabled={!reportReason} variant="destructive" size="sm">
                              Submit Report
                            </Button>
                            <Button type="button" variant="outline" size="sm" onClick={() => setReportDialogOpen(false)}>
                              Cancel
                            </Button>
                          </div>
                        </form>
                      </DialogContent>
                    </Dialog>
                  )}

                  {isModerator && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => handleModeratePost("pin")}>
                          <Pin className="h-4 w-4 mr-2" />
                          {post.pinned ? "Unpin" : "Pin"} Post
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleModeratePost("lock")}>
                          <Lock className="h-4 w-4 mr-2" />
                          {post.locked ? "Unlock" : "Lock"} Post
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleModeratePost("delete")}
                          className="text-red-600"
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Remove Post
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>
              </div>

              <h1 className="text-xl font-bold mb-3">{post.title}</h1>
              <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">{post.content}</p>

              <div className="flex items-center gap-4 mt-4 pt-4 border-t text-xs text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <Avatar className="h-5 w-5">
                    <AvatarImage src={post.authorPhotoURL} />
                    <AvatarFallback className="text-[8px]">{getInitials(post.authorName)}</AvatarFallback>
                  </Avatar>
                  <span className="font-medium">{post.authorName}</span>
                </div>
                <span>{formatDate(post.createdAt.toDate())}</span>
                <span className="flex items-center gap-1">
                  <Eye className="h-3 w-3" />
                  {post.viewCount} views
                </span>
                <span className="flex items-center gap-1">
                  <MessageCircle className="h-3 w-3" />
                  {post.commentCount} replies
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Comments */}
      <div className="space-y-4">
        <h2 className="font-semibold text-lg">
          {comments.length} {comments.length === 1 ? "Reply" : "Replies"}
        </h2>

        {comments.map((comment) => (
          <Card key={comment.id}>
            <CardContent className="pt-4 pb-4">
              <div className="flex items-start gap-3">
                <Avatar className="h-8 w-8 shrink-0">
                  <AvatarImage src={comment.authorPhotoURL} />
                  <AvatarFallback className="text-xs">{getInitials(comment.authorName)}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-sm">{comment.authorName}</span>
                    <span className="text-xs text-muted-foreground">
                      {formatRelativeTime(comment.createdAt.toDate())}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{comment.content}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}

        {/* Comment form */}
        {user ? (
          post.locked ? (
            <Card className="bg-gray-50">
              <CardContent className="pt-4 pb-4 text-center text-sm text-muted-foreground">
                <Lock className="h-4 w-4 mx-auto mb-1" />
                This discussion is locked. No new replies allowed.
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="pt-4">
                <form onSubmit={handleComment} className="space-y-3">
                  <div className="flex items-start gap-3">
                    <Avatar className="h-8 w-8 shrink-0">
                      <AvatarImage src={user.photoURL} />
                      <AvatarFallback className="text-xs">{getInitials(user.displayName || "U")}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <Textarea
                        placeholder="Write a reply..."
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        rows={3}
                        maxLength={2000}
                        className="resize-none"
                      />
                      <div className="flex justify-between items-center mt-2">
                        <span className="text-xs text-muted-foreground">{commentText.length}/2000</span>
                        <Button
                          type="submit"
                          size="sm"
                          disabled={submittingComment || !commentText.trim()}
                        >
                          {submittingComment ? (
                            <Loader2 className="h-4 w-4 animate-spin mr-2" />
                          ) : (
                            <Send className="h-4 w-4 mr-2" />
                          )}
                          Reply
                        </Button>
                      </div>
                    </div>
                  </div>
                </form>
              </CardContent>
            </Card>
          )
        ) : (
          <Card className="bg-gray-50">
            <CardContent className="pt-4 pb-4 text-center">
              <p className="text-sm text-muted-foreground mb-2">Sign in to join the discussion</p>
              <Button asChild size="sm">
                <Link href="/login">Sign In</Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
