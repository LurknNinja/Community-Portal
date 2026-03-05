"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  MessageSquare,
  Plus,
  Search,
  ThumbsUp,
  MessageCircle,
  Eye,
  Pin,
  Lock,
  ChevronRight,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { getForumPosts, votePost } from "@/lib/firestore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { formatRelativeTime, getInitials, truncate } from "@/lib/utils";
import { FORUM_CATEGORIES } from "@/lib/constants";
import type { ForumPost, ForumCategory } from "@/lib/types";
import { toast } from "@/hooks/use-toast";

const CATEGORY_COLORS: Record<string, string> = {
  general: "bg-gray-100 text-gray-800",
  questions: "bg-blue-100 text-blue-800",
  recommendations: "bg-green-100 text-green-800",
  complaints: "bg-red-100 text-red-800",
  suggestions: "bg-purple-100 text-purple-800",
  news: "bg-orange-100 text-orange-800",
};

export default function ForumPage() {
  const { user } = useAuth();
  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [voting, setVoting] = useState<string | null>(null);

  useEffect(() => {
    getForumPosts({ limit: 50 })
      .then(({ items }) => setPosts(items))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleVote = async (post: ForumPost, voteType: "up" | "down") => {
    if (!user) {
      toast({ title: "Sign in to vote", variant: "destructive" });
      return;
    }

    const hasVoted = voteType === "up"
      ? post.upvotes.includes(user.uid)
      : post.downvotes.includes(user.uid);

    setVoting(post.id);
    try {
      await votePost(post.id, user.uid, voteType, hasVoted);
      setPosts((prev) =>
        prev.map((p) => {
          if (p.id !== post.id) return p;
          const upvotes = voteType === "up"
            ? hasVoted ? p.upvotes.filter((id) => id !== user.uid) : [...p.upvotes, user.uid]
            : p.upvotes;
          const downvotes = voteType === "down"
            ? hasVoted ? p.downvotes.filter((id) => id !== user.uid) : [...p.downvotes, user.uid]
            : p.downvotes;
          return { ...p, upvotes, downvotes };
        })
      );
    } catch {
      toast({ title: "Failed to vote", variant: "destructive" });
    } finally {
      setVoting(null);
    }
  };

  const filtered = posts.filter((p) => {
    const matchSearch =
      !search ||
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.content.toLowerCase().includes(search.toLowerCase());
    const matchCat = selectedCategory === "all" || p.category === selectedCategory;
    return matchSearch && matchCat;
  });

  const pinned = filtered.filter((p) => p.pinned);
  const regular = filtered.filter((p) => !p.pinned);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <MessageSquare className="h-6 w-6 text-purple-600" />
            Community Forum
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Ask questions, share recommendations, and discuss community topics
          </p>
        </div>
        {user && (
          <Button asChild>
            <Link href="/forum/new">
              <Plus className="h-4 w-4 mr-2" />
              Start Discussion
            </Link>
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search discussions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant={selectedCategory === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedCategory("all")}
          >
            All
          </Button>
          {FORUM_CATEGORIES.map((cat) => (
            <Button
              key={cat.value}
              variant={selectedCategory === cat.value ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory(cat.value)}
            >
              {cat.label}
            </Button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-28 rounded-lg bg-gray-200 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <MessageSquare className="h-10 w-10 mx-auto mb-3 opacity-20" />
          <p className="font-medium">No discussions found</p>
          <p className="text-sm mt-1">
            {search || selectedCategory !== "all"
              ? "Try different filters."
              : "Start a conversation with your neighbors!"}
          </p>
          {user && (
            <Button asChild className="mt-4">
              <Link href="/forum/new">Start Discussion</Link>
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {pinned.length > 0 && (
            <div className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
                <Pin className="h-3.5 w-3.5" />
                Pinned
              </h2>
              {pinned.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  user={user}
                  voting={voting}
                  onVote={handleVote}
                />
              ))}
            </div>
          )}

          {regular.length > 0 && (
            <div className="space-y-2">
              {pinned.length > 0 && (
                <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Recent Discussions
                </h2>
              )}
              {regular.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  user={user}
                  voting={voting}
                  onVote={handleVote}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function PostCard({
  post,
  user,
  voting,
  onVote,
}: {
  post: ForumPost;
  user: { uid: string } | null;
  voting: string | null;
  onVote: (post: ForumPost, type: "up" | "down") => void;
}) {
  const hasUpvoted = user ? post.upvotes.includes(user.uid) : false;
  const score = post.upvotes.length - post.downvotes.length;

  return (
    <Card className="hover:shadow-sm transition-shadow">
      <CardContent className="pt-4 pb-4">
        <div className="flex gap-4">
          {/* Vote column */}
          <div className="flex flex-col items-center gap-1 shrink-0">
            <button
              onClick={() => onVote(post, "up")}
              disabled={voting === post.id}
              className={`p-1 rounded transition-colors ${
                hasUpvoted ? "text-primary" : "text-muted-foreground hover:text-primary"
              }`}
            >
              <ThumbsUp className="h-4 w-4" />
            </button>
            <span className="text-sm font-semibold">{score}</span>
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              {post.pinned && (
                <Badge variant="default" className="text-xs">
                  <Pin className="h-2.5 w-2.5 mr-1" />
                  Pinned
                </Badge>
              )}
              {post.locked && (
                <Badge variant="secondary" className="text-xs">
                  <Lock className="h-2.5 w-2.5 mr-1" />
                  Locked
                </Badge>
              )}
              <span
                className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${CATEGORY_COLORS[post.category]}`}
              >
                {post.category}
              </span>
            </div>

            <Link href={`/forum/${post.id}`}>
              <h3 className="font-semibold leading-tight hover:text-primary transition-colors">
                {post.title}
              </h3>
            </Link>
            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
              {truncate(post.content, 150)}
            </p>

            <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <Avatar className="h-5 w-5">
                  <AvatarImage src={post.authorPhotoURL} />
                  <AvatarFallback className="text-[8px]">{getInitials(post.authorName)}</AvatarFallback>
                </Avatar>
                <span>{post.authorName}</span>
              </div>
              <span className="flex items-center gap-1">
                <MessageCircle className="h-3 w-3" />
                {post.commentCount}
              </span>
              <span className="flex items-center gap-1">
                <Eye className="h-3 w-3" />
                {post.viewCount}
              </span>
              <span>{formatRelativeTime(post.createdAt.toDate())}</span>
            </div>
          </div>

          <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0 mt-1" />
        </div>
      </CardContent>
    </Card>
  );
}
