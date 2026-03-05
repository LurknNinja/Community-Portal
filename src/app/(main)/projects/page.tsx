"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Lightbulb, Plus, Users, DollarSign, Target, Search, CheckCircle2, Clock } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { getProjects, volunteerForProject } from "@/lib/firestore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { formatCurrency, formatDate, truncate } from "@/lib/utils";
import type { CommunityProject, ProjectStatus } from "@/lib/types";
import { toast } from "@/hooks/use-toast";

const STATUS_CONFIG: Record<ProjectStatus, { label: string; color: string }> = {
  open: { label: "Open", color: "bg-green-100 text-green-800" },
  in_progress: { label: "In Progress", color: "bg-blue-100 text-blue-800" },
  completed: { label: "Completed", color: "bg-gray-100 text-gray-800" },
  cancelled: { label: "Cancelled", color: "bg-red-100 text-red-800" },
};

export default function ProjectsPage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<CommunityProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [volunteering, setVolunteering] = useState<string | null>(null);

  useEffect(() => {
    getProjects({ limit: 50 })
      .then(({ items }) => setProjects(items))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleVolunteer = async (project: CommunityProject) => {
    if (!user) {
      toast({ title: "Sign in to volunteer", variant: "destructive" });
      return;
    }
    const isVolunteering = project.volunteerIds.includes(user.uid);
    setVolunteering(project.id);
    try {
      await volunteerForProject(project.id, user.uid, !isVolunteering);
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== project.id) return p;
          return {
            ...p,
            volunteerIds: isVolunteering
              ? p.volunteerIds.filter((id) => id !== user.uid)
              : [...p.volunteerIds, user.uid],
            volunteerSpotsFilled: isVolunteering
              ? p.volunteerSpotsFilled - 1
              : p.volunteerSpotsFilled + 1,
          };
        })
      );
      toast({
        title: isVolunteering ? "Removed from volunteers" : "You're volunteering!",
        variant: "success",
      });
    } catch {
      toast({ title: "Failed to update volunteer status", variant: "destructive" });
    } finally {
      setVolunteering(null);
    }
  };

  const filtered = projects.filter((p) => {
    const matchSearch =
      !search ||
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.description.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "all" || p.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Lightbulb className="h-6 w-6 text-yellow-500" />
            Community Projects
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Volunteer or contribute to local initiatives that improve our community
          </p>
        </div>
        {user && (
          <Button asChild>
            <Link href="/projects/new">
              <Plus className="h-4 w-4 mr-2" />
              New Project
            </Link>
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search projects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex gap-2">
          {["all", "open", "in_progress", "completed"].map((status) => (
            <Button
              key={status}
              variant={statusFilter === status ? "default" : "outline"}
              size="sm"
              onClick={() => setStatusFilter(status)}
            >
              {status === "all" ? "All" : status === "in_progress" ? "In Progress" : status.charAt(0).toUpperCase() + status.slice(1)}
            </Button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-52 rounded-lg bg-gray-200 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <Lightbulb className="h-10 w-10 mx-auto mb-3 opacity-20" />
          <p className="font-medium">No projects found</p>
          <p className="text-sm mt-1">Start a community project to improve your neighborhood!</p>
          {user && (
            <Button asChild className="mt-4">
              <Link href="/projects/new">Start Project</Link>
            </Button>
          )}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {filtered.map((project) => {
            const isVolunteering = user ? project.volunteerIds.includes(user.uid) : false;
            const hasGoal = project.goalAmount && project.goalAmount > 0;
            const fundingPct = hasGoal
              ? Math.min(100, Math.round((project.raisedAmount / project.goalAmount!) * 100))
              : 0;
            const hasVolunteerSpots = project.volunteerSpotsTotal && project.volunteerSpotsTotal > 0;
            const volunteerPct = hasVolunteerSpots
              ? Math.min(100, Math.round((project.volunteerSpotsFilled / project.volunteerSpotsTotal!) * 100))
              : 0;
            const statusConfig = STATUS_CONFIG[project.status];

            return (
              <Card key={project.id} className="overflow-hidden hover:shadow-md transition-shadow">
                {project.imageUrl && (
                  <div className="h-40 overflow-hidden">
                    <img src={project.imageUrl} alt={project.title} className="w-full h-full object-cover" />
                  </div>
                )}
                <CardContent className={project.imageUrl ? "pt-3" : "pt-4"}>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${statusConfig.color}`}>
                      {statusConfig.label}
                    </span>
                    {project.targetDate && (
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Target className="h-3 w-3" />
                        {formatDate(project.targetDate.toDate())}
                      </span>
                    )}
                  </div>

                  <Link href={`/projects/${project.id}`}>
                    <h3 className="font-semibold leading-tight hover:text-primary transition-colors mb-1">
                      {project.title}
                    </h3>
                  </Link>
                  <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                    {truncate(project.description, 120)}
                  </p>

                  {/* Funding progress */}
                  {hasGoal && (
                    <div className="mb-3">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="flex items-center gap-1 font-medium text-green-700">
                          <DollarSign className="h-3 w-3" />
                          {formatCurrency(project.raisedAmount)} raised
                        </span>
                        <span className="text-muted-foreground">
                          of {formatCurrency(project.goalAmount!)} goal
                        </span>
                      </div>
                      <Progress value={fundingPct} className="h-2" />
                      <p className="text-xs text-muted-foreground mt-0.5">{fundingPct}% funded</p>
                    </div>
                  )}

                  {/* Volunteer spots */}
                  {hasVolunteerSpots && (
                    <div className="mb-3">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="flex items-center gap-1 font-medium text-blue-700">
                          <Users className="h-3 w-3" />
                          {project.volunteerSpotsFilled} volunteers
                        </span>
                        <span className="text-muted-foreground">
                          of {project.volunteerSpotsTotal} spots
                        </span>
                      </div>
                      <Progress value={volunteerPct} className="h-2 bg-blue-100 [&>div]:bg-blue-500" />
                    </div>
                  )}

                  <div className="flex gap-2 mt-3">
                    {project.status !== "completed" && project.status !== "cancelled" && (
                      <Button
                        size="sm"
                        variant={isVolunteering ? "outline" : "default"}
                        onClick={() => handleVolunteer(project)}
                        disabled={volunteering === project.id}
                        className="flex-1"
                      >
                        <Users className="h-3.5 w-3.5 mr-1.5" />
                        {volunteering === project.id
                          ? "..."
                          : isVolunteering
                          ? "Leave"
                          : "Volunteer"}
                      </Button>
                    )}
                    <Button asChild size="sm" variant="outline" className="flex-1">
                      <Link href={`/projects/${project.id}`}>Details</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
