"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Megaphone,
  AlertTriangle,
  Calendar,
  ShoppingBag,
  Lightbulb,
  MessageSquare,
  ArrowRight,
  MapPin,
  Clock,
  TrendingUp,
  Users,
  Bell,
  ChevronRight,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { getHomeFeed } from "@/lib/firestore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatRelativeTime, truncate } from "@/lib/utils";
import { ALERT_SEVERITY_CONFIG } from "@/lib/constants";
import type { Announcement, Alert, Event, ForumPost } from "@/lib/types";

interface HomeFeedData {
  announcements: Announcement[];
  alerts: Alert[];
  events: Event[];
  forumPosts: ForumPost[];
}

const quickLinks = [
  { href: "/announcements/new", label: "Post Announcement", icon: Megaphone, color: "bg-blue-50 text-blue-600 hover:bg-blue-100" },
  { href: "/events/new", label: "Create Event", icon: Calendar, color: "bg-green-50 text-green-600 hover:bg-green-100" },
  { href: "/marketplace/new", label: "List Item", icon: ShoppingBag, color: "bg-orange-50 text-orange-600 hover:bg-orange-100" },
  { href: "/forum/new", label: "Start Discussion", icon: MessageSquare, color: "bg-purple-50 text-purple-600 hover:bg-purple-100" },
  { href: "/projects/new", label: "New Project", icon: Lightbulb, color: "bg-yellow-50 text-yellow-600 hover:bg-yellow-100" },
];

const stats = [
  { label: "Residents", value: "2,847", icon: Users, color: "text-blue-600" },
  { label: "Active Posts", value: "134", icon: TrendingUp, color: "text-green-600" },
  { label: "Upcoming Events", value: "12", icon: Calendar, color: "text-purple-600" },
  { label: "Active Alerts", value: "2", icon: Bell, color: "text-red-600" },
];

export default function HomePage() {
  const { user } = useAuth();
  const [feedData, setFeedData] = useState<HomeFeedData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getHomeFeed()
      .then(setFeedData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6 md:p-8">
        <div className="max-w-2xl">
          <h1 className="text-2xl md:text-3xl font-bold">
            {user ? `Welcome back, ${user.displayName?.split(" ")[0]}! 👋` : "Welcome to Community Portal Hub"}
          </h1>
          <p className="mt-2 text-blue-100 text-sm md:text-base">
            {user
              ? "Stay up to date with what's happening in your community."
              : "Your neighborhood's digital home. Sign in to get involved."}
          </p>
          {!user && (
            <div className="mt-4 flex gap-3">
              <Button asChild variant="secondary" className="bg-white text-blue-600 hover:bg-blue-50">
                <Link href="/register">Join Your Community</Link>
              </Button>
              <Button asChild variant="outline" className="border-white text-white hover:bg-blue-600/50">
                <Link href="/login">Sign In</Link>
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Active Alerts */}
      {feedData?.alerts && feedData.alerts.length > 0 && (
        <div className="space-y-2">
          {feedData.alerts.map((alert) => {
            const config = ALERT_SEVERITY_CONFIG[alert.severity];
            return (
              <div key={alert.id} className={`rounded-lg border p-4 ${config.color}`}>
                <div className="flex items-start gap-3">
                  <AlertTriangle className={`h-5 w-5 mt-0.5 shrink-0 ${config.iconColor}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${config.badgeColor}`}>
                        {config.label.toUpperCase()}
                      </span>
                      <h3 className="font-semibold text-sm">{alert.title}</h3>
                    </div>
                    <p className="text-sm mt-1 opacity-90">{truncate(alert.content, 150)}</p>
                    {alert.contactInfo && (
                      <p className="text-xs mt-1 font-medium">Contact: {alert.contactInfo}</p>
                    )}
                  </div>
                  <span className="text-xs opacity-60 shrink-0">
                    {formatRelativeTime(alert.createdAt.toDate())}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Loading state */}
      {loading && (
        <div className="space-y-2">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="h-20 rounded-lg bg-gray-200 animate-pulse" />
          ))}
        </div>
      )}

      {/* Community Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="text-center">
              <CardContent className="pt-4 pb-4">
                <Icon className={`h-6 w-6 mx-auto mb-1 ${stat.color}`} />
                <div className="text-2xl font-bold">{stat.value}</div>
                <div className="text-xs text-muted-foreground">{stat.label}</div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Quick Actions */}
      {user && (
        <div>
          <h2 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wide">Quick Actions</h2>
          <div className="flex flex-wrap gap-2">
            {quickLinks.map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${link.color}`}
                >
                  <Icon className="h-4 w-4" />
                  {link.label}
                </Link>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-3 gap-6">
        {/* Announcements */}
        <div className="md:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Megaphone className="h-5 w-5 text-blue-600" />
              Latest Announcements
            </h2>
            <Button asChild variant="ghost" size="sm">
              <Link href="/announcements" className="flex items-center gap-1 text-sm">
                View all <ArrowRight className="h-3 w-3" />
              </Link>
            </Button>
          </div>

          {loading ? (
            [...Array(3)].map((_, i) => (
              <Card key={i}>
                <CardContent className="pt-4">
                  <div className="h-4 w-3/4 bg-gray-200 animate-pulse rounded mb-2" />
                  <div className="h-3 w-full bg-gray-100 animate-pulse rounded mb-1" />
                  <div className="h-3 w-2/3 bg-gray-100 animate-pulse rounded" />
                </CardContent>
              </Card>
            ))
          ) : feedData?.announcements.length === 0 ? (
            <Card>
              <CardContent className="pt-6 pb-6 text-center text-muted-foreground">
                <Megaphone className="h-8 w-8 mx-auto mb-2 opacity-30" />
                <p className="text-sm">No announcements yet.</p>
              </CardContent>
            </Card>
          ) : (
            feedData?.announcements.map((announcement) => (
              <Link key={announcement.id} href={`/announcements/${announcement.id}`}>
                <Card className="hover:shadow-md transition-shadow cursor-pointer">
                  <CardContent className="pt-4">
                    <div className="flex items-start gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          {announcement.pinned && (
                            <Badge variant="default" className="text-xs">Pinned</Badge>
                          )}
                          <Badge variant="secondary" className="text-xs capitalize">
                            {announcement.authorRole}
                          </Badge>
                        </div>
                        <h3 className="font-semibold text-sm leading-tight">{announcement.title}</h3>
                        <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                          {truncate(announcement.content, 120)}
                        </p>
                        <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                          <span>{announcement.authorName}</span>
                          <span>•</span>
                          <span>{formatRelativeTime(announcement.createdAt.toDate())}</span>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0 mt-1" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))
          )}
        </div>

        {/* Sidebar: Events + Forum */}
        <div className="space-y-6">
          {/* Upcoming Events */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Calendar className="h-5 w-5 text-green-600" />
                Upcoming Events
              </h2>
              <Button asChild variant="ghost" size="sm">
                <Link href="/events" className="text-sm">
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </Button>
            </div>

            <div className="space-y-2">
              {loading ? (
                [...Array(3)].map((_, i) => (
                  <div key={i} className="h-16 rounded-lg bg-gray-200 animate-pulse" />
                ))
              ) : feedData?.events.length === 0 ? (
                <Card>
                  <CardContent className="pt-4 pb-4 text-center text-muted-foreground text-sm">
                    No upcoming events.
                  </CardContent>
                </Card>
              ) : (
                feedData?.events.slice(0, 4).map((event) => (
                  <Link key={event.id} href={`/events/${event.id}`}>
                    <Card className="hover:shadow-sm transition-shadow cursor-pointer">
                      <CardContent className="py-3 px-4">
                        <p className="font-medium text-sm line-clamp-1">{event.title}</p>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(event.startDate.toDate())}
                          </span>
                          {event.location && (
                            <span className="flex items-center gap-1 truncate">
                              <MapPin className="h-3 w-3 shrink-0" />
                              <span className="truncate">{event.location}</span>
                            </span>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))
              )}
            </div>
            <Button asChild variant="outline" size="sm" className="w-full mt-2">
              <Link href="/events">View All Events</Link>
            </Button>
          </div>

          {/* Recent Forum Posts */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-purple-600" />
                Forum
              </h2>
              <Button asChild variant="ghost" size="sm">
                <Link href="/forum">
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </Button>
            </div>

            <div className="space-y-2">
              {loading ? (
                [...Array(3)].map((_, i) => (
                  <div key={i} className="h-14 rounded-lg bg-gray-200 animate-pulse" />
                ))
              ) : (
                feedData?.forumPosts.slice(0, 4).map((post) => (
                  <Link key={post.id} href={`/forum/${post.id}`}>
                    <Card className="hover:shadow-sm transition-shadow cursor-pointer">
                      <CardContent className="py-3 px-4">
                        <p className="font-medium text-sm line-clamp-1">{post.title}</p>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1">
                          <Badge variant="outline" className="text-xs capitalize">{post.category}</Badge>
                          <span>{post.commentCount} replies</span>
                          <span>{formatRelativeTime(post.createdAt.toDate())}</span>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))
              )}
            </div>
            <Button asChild variant="outline" size="sm" className="w-full mt-2">
              <Link href="/forum">View All Discussions</Link>
            </Button>
          </div>
        </div>
      </div>

      {/* Marketplace & Projects Row */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-orange-500" />
                Marketplace
              </CardTitle>
              <Button asChild variant="ghost" size="sm">
                <Link href="/marketplace" className="flex items-center gap-1 text-sm">
                  View all <ArrowRight className="h-3 w-3" />
                </Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Buy, sell, or give away items with neighbors. Browse the local marketplace.
            </p>
            <Button asChild className="w-full mt-3" variant="outline">
              <Link href="/marketplace">Browse Listings</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Lightbulb className="h-5 w-5 text-yellow-500" />
                Community Projects
              </CardTitle>
              <Button asChild variant="ghost" size="sm">
                <Link href="/projects" className="flex items-center gap-1 text-sm">
                  View all <ArrowRight className="h-3 w-3" />
                </Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Support local initiatives. Volunteer or donate to improve our neighborhood.
            </p>
            <Button asChild className="w-full mt-3" variant="outline">
              <Link href="/projects">Explore Projects</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
