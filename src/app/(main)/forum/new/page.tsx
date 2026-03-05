"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { createForumPost, checkRateLimit } from "@/lib/firestore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertTriangle, Loader2, MessageSquare, ArrowLeft } from "lucide-react";
import { FORUM_CATEGORIES } from "@/lib/constants";
import { toast } from "@/hooks/use-toast";
import type { ForumCategory } from "@/lib/types";

const COMMUNITY_RULES = [
  "Be respectful and constructive",
  "No personal attacks or harassment",
  "No spam or self-promotion",
  "Keep discussions relevant to the community",
  "Protect your privacy — don't share personal info publicly",
];

export default function NewForumPostPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState<ForumCategory>("general");
  const [tags, setTags] = useState("");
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
      const { allowed } = await checkRateLimit(user.uid, "post");
      if (!allowed) {
        setError("You've reached the posting limit. Please try again in an hour.");
        return;
      }

      const tagList = tags.split(",").map((t) => t.trim()).filter(Boolean).slice(0, 5);

      await createForumPost({
        title: title.trim(),
        content: content.trim(),
        category,
        authorId: user.uid,
        authorName: user.displayName || "Community Member",
        authorPhotoURL: user.photoURL,
        status: "approved",
        pinned: false,
        locked: false,
        tags: tagList,
        imageUrls: [],
      });

      toast({ title: "Discussion posted!", variant: "success" });
      router.push("/forum");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to post discussion");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="ghost" size="icon">
          <Link href="/forum"><ArrowLeft className="h-4 w-4" /></Link>
        </Button>
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-purple-600" />
            Start Discussion
          </h1>
          <p className="text-sm text-muted-foreground">Ask a question or share something with the community</p>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2">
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
                  <Label>Category *</Label>
                  <Select value={category} onValueChange={(v) => setCategory(v as ForumCategory)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {FORUM_CATEGORIES.map((cat) => (
                        <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="title">Title *</Label>
                  <Input
                    id="title"
                    placeholder="e.g., Anyone know a good plumber in Oak Park?"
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
                    placeholder="Share more details, context, or your question..."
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
                  <Label htmlFor="tags">Tags (comma-separated, optional)</Label>
                  <Input
                    id="tags"
                    placeholder="e.g., plumbing, recommendations, north-end"
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <Button type="submit" disabled={loading || !title.trim() || !content.trim()}>
                    {loading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                    Post Discussion
                  </Button>
                  <Button asChild variant="outline">
                    <Link href="/forum">Cancel</Link>
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Community Rules sidebar */}
        <div>
          <Card className="bg-purple-50 border-purple-200">
            <CardContent className="pt-4">
              <h3 className="font-semibold text-sm text-purple-800 mb-2">Community Rules</h3>
              <ul className="space-y-1.5">
                {COMMUNITY_RULES.map((rule, i) => (
                  <li key={i} className="text-xs text-purple-700 flex gap-1.5">
                    <span className="font-bold">{i + 1}.</span>
                    {rule}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
