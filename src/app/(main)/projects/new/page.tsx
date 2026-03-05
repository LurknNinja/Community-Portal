"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { createProject } from "@/lib/firestore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { AlertTriangle, Loader2, Lightbulb, ArrowLeft } from "lucide-react";
import { Timestamp } from "firebase/firestore";
import { toast } from "@/hooks/use-toast";

export default function NewProjectPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Community Improvement");
  const [goalAmount, setGoalAmount] = useState("");
  const [volunteerSpots, setVolunteerSpots] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!user) {
    router.push("/login");
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;

    setError("");
    setLoading(true);

    try {
      await createProject({
        title: title.trim(),
        description: description.trim(),
        category: category.trim(),
        status: "open",
        authorId: user.uid,
        authorName: user.displayName || "Community Member",
        goalAmount: goalAmount ? parseFloat(goalAmount) : undefined,
        volunteerSpotsTotal: volunteerSpots ? parseInt(volunteerSpots) : undefined,
        targetDate: targetDate ? Timestamp.fromDate(new Date(targetDate)) : undefined,
        tags: [],
      });

      toast({ title: "Project created!", description: "Your project is now live.", variant: "success" });
      router.push("/projects");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create project");
    } finally {
      setLoading(false);
    }
  };

  const PROJECT_CATEGORIES = [
    "Community Improvement",
    "Environment & Sustainability",
    "Safety & Security",
    "Parks & Recreation",
    "Education & Youth",
    "Senior Services",
    "Infrastructure",
    "Arts & Culture",
    "Health & Wellness",
    "Other",
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="ghost" size="icon">
          <Link href="/projects"><ArrowLeft className="h-4 w-4" /></Link>
        </Button>
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-yellow-500" />
            Start a Community Project
          </h1>
          <p className="text-sm text-muted-foreground">Mobilize volunteers and funding for your initiative</p>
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
              <Label htmlFor="title">Project Title *</Label>
              <Input
                id="title"
                placeholder="e.g., Community Garden Renovation"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={120}
                required
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="category">Category</Label>
              <select
                id="category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                {PROJECT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                placeholder="Describe your project, its goals, and how residents can help..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={6}
                maxLength={5000}
                required
                className="resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="goalAmount">Funding Goal ($, optional)</Label>
                <Input
                  id="goalAmount"
                  type="number"
                  placeholder="e.g., 5000"
                  value={goalAmount}
                  onChange={(e) => setGoalAmount(e.target.value)}
                  min="0"
                  step="1"
                />
                <p className="text-xs text-muted-foreground">Leave blank if not seeking funds</p>
              </div>
              <div className="space-y-1">
                <Label htmlFor="volunteerSpots">Volunteer Spots (optional)</Label>
                <Input
                  id="volunteerSpots"
                  type="number"
                  placeholder="e.g., 20"
                  value={volunteerSpots}
                  onChange={(e) => setVolunteerSpots(e.target.value)}
                  min="1"
                />
                <p className="text-xs text-muted-foreground">Leave blank for unlimited</p>
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="targetDate">Target Completion Date (optional)</Label>
              <Input
                id="targetDate"
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
              />
            </div>

            <div className="flex gap-3 pt-2">
              <Button type="submit" disabled={loading || !title.trim() || !description.trim()}>
                {loading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                Launch Project
              </Button>
              <Button asChild variant="outline">
                <Link href="/projects">Cancel</Link>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
