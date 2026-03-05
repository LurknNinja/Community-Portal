"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Megaphone, Plus, Pin, Eye, ChevronRight, Search } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { getAnnouncements } from "@/lib/firestore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatRelativeTime, truncate } from "@/lib/utils";
import type { Announcement } from "@/lib/types";
import type { Metadata } from "next";

export default function AnnouncementsPage() {
  const { user, isModerator } = useAuth();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    getAnnouncements({ limit: 50 })
      .then(({ items }) => setAnnouncements(items))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filtered = search
    ? announcements.filter(
        (a) =>
          a.title.toLowerCase().includes(search.toLowerCase()) ||
          a.content.toLowerCase().includes(search.toLowerCase())
      )
    : announcements;

  const pinned = filtered.filter((a) => a.pinned);
  const regular = filtered.filter((a) => !a.pinned);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Megaphone className="h-6 w-6 text-blue-600" />
            Announcements
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Official posts and updates from community leaders
          </p>
        </div>
        {user && (
          <Button asChild>
            <Link href="/announcements/new">
              <Plus className="h-4 w-4 mr-2" />
              Post Announcement
            </Link>
          </Button>
        )}
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search announcements..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-24 rounded-lg bg-gray-200 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Pinned */}
          {pinned.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                <Pin className="h-3.5 w-3.5" />
                Pinned
              </h2>
              {pinned.map((announcement) => (
                <AnnouncementCard key={announcement.id} announcement={announcement} />
              ))}
            </div>
          )}

          {/* Regular */}
          {regular.length > 0 ? (
            <div className="space-y-3">
              {pinned.length > 0 && (
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                  Recent
                </h2>
              )}
              {regular.map((announcement) => (
                <AnnouncementCard key={announcement.id} announcement={announcement} />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              <Megaphone className="h-10 w-10 mx-auto mb-3 opacity-20" />
              <p className="font-medium">No announcements found</p>
              <p className="text-sm mt-1">
                {search ? "Try a different search term." : "Be the first to post an announcement."}
              </p>
              {user && !search && (
                <Button asChild className="mt-4">
                  <Link href="/announcements/new">Post Announcement</Link>
                </Button>
              )}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

function AnnouncementCard({ announcement }: { announcement: Announcement }) {
  return (
    <Link href={`/announcements/${announcement.id}`}>
      <Card className="hover:shadow-md transition-shadow cursor-pointer border-l-4 border-l-blue-500">
        <CardContent className="pt-4 pb-4">
          <div className="flex items-start gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                {announcement.pinned && (
                  <Badge variant="default" className="text-xs flex items-center gap-1">
                    <Pin className="h-2.5 w-2.5" />
                    Pinned
                  </Badge>
                )}
                <Badge
                  variant={announcement.authorRole === "admin" ? "default" : "secondary"}
                  className="text-xs capitalize"
                >
                  {announcement.authorRole}
                </Badge>
                {announcement.tags.map((tag) => (
                  <Badge key={tag} variant="outline" className="text-xs">
                    {tag}
                  </Badge>
                ))}
              </div>
              <h3 className="font-semibold leading-tight">{announcement.title}</h3>
              <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                {truncate(announcement.content, 180)}
              </p>
              <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                <span className="font-medium text-foreground">{announcement.authorName}</span>
                <span>•</span>
                <span>{formatRelativeTime(announcement.createdAt.toDate())}</span>
                <span className="flex items-center gap-0.5">
                  <Eye className="h-3 w-3" />
                  {announcement.viewCount}
                </span>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 text-muted-foreground shrink-0 mt-1" />
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
