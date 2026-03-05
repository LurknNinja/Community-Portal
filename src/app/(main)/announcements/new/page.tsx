"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { createAnnouncement, checkRateLimit } from "@/lib/firestore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle, Loader2, Megaphone, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { toast } from "@/hooks/use-toast";

export default function NewAnnouncementPage() {
  const { user, isModerator } = useAuth();
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState("");
  const [pinned, setPinned] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!user) {
    router.push("/login");
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    setError("");
    setLoading(true);

    try {
      const { allowed, remaining } = await checkRateLimit(user.uid, "post");
      if (!allowed) {
        setError("You've reached the posting limit. Please try again later.");
        return;
      }

      const tagList = tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 5);

      await createAnnouncement({
        title: title.trim(),
        content: content.trim(),
        authorId: user.uid,
        authorName: user.displayName || "Community Member",
        authorRole: user.role,
        pinned: isModerator ? pinned : false,
        tags: tagList,
        attachments: [],
        status: isModerator ? "approved" : "pending",
      });

      toast({
        title: "Announcement submitted!",
        description: isModerator
          ? "Your announcement is now live."
          : "Your announcement is pending moderator approval.",
        variant: "success",
      });

      router.push("/announcements");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to submit announcement");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="ghost" size="icon">
          <Link href="/announcements">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <Megaphone className="h-5 w-5 text-blue-600" />
            New Announcement
          </h1>
          <p className="text-sm text-muted-foreground">
            {isModerator
              ? "Your post will be published immediately."
              : "Your post will be reviewed before publishing."}
          </p>
        </div>
      </div>

      <Card>
        <CardContent className="pt-6">
          {error && (
            <div className="flex items-start gap-2 rounded-md bg-red-50 border border-red-200 p-3 text-sm text-red-700 mb-4">
              <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="title">Title *</Label>
              <Input
                id="title"
                placeholder="e.g., Water main maintenance scheduled for Tuesday"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={120}
                required
              />
              <p className="text-xs text-muted-foreground text-right">{title.length}/120</p>
            </div>

            <div className="space-y-1">
              <Label htmlFor="content">Content *</Label>
              <Textarea
                id="content"
                placeholder="Provide details about your announcement..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={8}
                maxLength={5000}
                required
                className="resize-none"
              />
              <p className="text-xs text-muted-foreground text-right">{content.length}/5000</p>
            </div>

            <div className="space-y-1">
              <Label htmlFor="tags">Tags (optional, comma-separated)</Label>
              <Input
                id="tags"
                placeholder="e.g., maintenance, utilities, roads"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">Up to 5 tags to help residents find this post.</p>
            </div>

            {isModerator && (
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="pinned"
                  checked={pinned}
                  onChange={(e) => setPinned(e.target.checked)}
                  className="h-4 w-4 rounded"
                />
                <Label htmlFor="pinned">Pin to top of announcements</Label>
              </div>
            )}

            {!isModerator && (
              <div className="rounded-md bg-yellow-50 border border-yellow-200 p-3 text-sm text-yellow-800">
                <strong>Note:</strong> Your announcement will be reviewed by a moderator before it appears publicly.
                This typically takes 24-48 hours.
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <Button type="submit" disabled={loading || !title.trim() || !content.trim()}>
                {loading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                {isModerator ? "Publish Announcement" : "Submit for Review"}
              </Button>
              <Button asChild variant="outline">
                <Link href="/announcements">Cancel</Link>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
