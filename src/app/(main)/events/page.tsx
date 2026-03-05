"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, Plus, MapPin, Clock, Users, Tag, Search } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { getEvents, rsvpEvent } from "@/lib/firestore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDate, formatRelativeTime, formatCurrency } from "@/lib/utils";
import { EVENT_CATEGORIES } from "@/lib/constants";
import type { Event, EventCategory } from "@/lib/types";
import { toast } from "@/hooks/use-toast";

const CATEGORY_COLORS: Record<EventCategory, string> = {
  community: "bg-blue-100 text-blue-800",
  meeting: "bg-gray-100 text-gray-800",
  social: "bg-pink-100 text-pink-800",
  sports: "bg-green-100 text-green-800",
  kids: "bg-yellow-100 text-yellow-800",
  education: "bg-purple-100 text-purple-800",
  other: "bg-orange-100 text-orange-800",
};

export default function EventsPage() {
  const { user } = useAuth();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [rsvping, setRsvping] = useState<string | null>(null);

  useEffect(() => {
    getEvents({ limit: 50, upcoming: true })
      .then(({ items }) => setEvents(items))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleRsvp = async (event: Event) => {
    if (!user) {
      toast({ title: "Sign in to RSVP", variant: "destructive" });
      return;
    }
    const isAttending = event.attendeeIds.includes(user.uid);
    setRsvping(event.id);
    try {
      await rsvpEvent(event.id, user.uid, !isAttending);
      setEvents((prev) =>
        prev.map((e) => {
          if (e.id !== event.id) return e;
          return {
            ...e,
            attendeeIds: isAttending
              ? e.attendeeIds.filter((id) => id !== user.uid)
              : [...e.attendeeIds, user.uid],
          };
        })
      );
      toast({
        title: isAttending ? "RSVP cancelled" : "RSVP confirmed!",
        variant: "success",
      });
    } catch {
      toast({ title: "Failed to update RSVP", variant: "destructive" });
    } finally {
      setRsvping(null);
    }
  };

  const filtered = events.filter((e) => {
    const matchSearch =
      !search ||
      e.title.toLowerCase().includes(search.toLowerCase()) ||
      e.location.toLowerCase().includes(search.toLowerCase());
    const matchCat = selectedCategory === "all" || e.category === selectedCategory;
    return matchSearch && matchCat;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Calendar className="h-6 w-6 text-green-600" />
            Community Events
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Discover and join local events and activities
          </p>
        </div>
        {user && (
          <Button asChild>
            <Link href="/events/new">
              <Plus className="h-4 w-4 mr-2" />
              Create Event
            </Link>
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search events..."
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
          {EVENT_CATEGORIES.map((cat) => (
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
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-48 rounded-lg bg-gray-200 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <Calendar className="h-10 w-10 mx-auto mb-3 opacity-20" />
          <p className="font-medium">No events found</p>
          <p className="text-sm mt-1">
            {search || selectedCategory !== "all"
              ? "Try adjusting your filters."
              : "Be the first to create an event!"}
          </p>
          {user && (
            <Button asChild className="mt-4">
              <Link href="/events/new">Create Event</Link>
            </Button>
          )}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((event) => {
            const isAttending = user ? event.attendeeIds.includes(user.uid) : false;
            const isFull =
              event.maxAttendees != null && event.attendeeIds.length >= event.maxAttendees;

            return (
              <Card key={event.id} className="overflow-hidden hover:shadow-md transition-shadow">
                {event.imageUrl && (
                  <div className="h-36 overflow-hidden bg-gray-100">
                    <img
                      src={event.imageUrl}
                      alt={event.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <CardContent className={`${event.imageUrl ? "pt-3" : "pt-4"}`}>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span
                      className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${CATEGORY_COLORS[event.category as EventCategory]}`}
                    >
                      {event.category}
                    </span>
                    {event.isFree ? (
                      <span className="text-xs font-medium text-green-600">Free</span>
                    ) : event.cost ? (
                      <span className="text-xs font-medium">{formatCurrency(event.cost)}</span>
                    ) : null}
                  </div>

                  <Link href={`/events/${event.id}`}>
                    <h3 className="font-semibold leading-tight hover:text-primary transition-colors line-clamp-2 mb-2">
                      {event.title}
                    </h3>
                  </Link>

                  <div className="space-y-1 text-sm text-muted-foreground mb-3">
                    <div className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {formatDate(event.startDate.toDate())},{" "}
                        {new Intl.DateTimeFormat("en-US", {
                          hour: "numeric",
                          minute: "2-digit",
                        }).format(event.startDate.toDate())}
                      </span>
                    </div>
                    {event.location && (
                      <div className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{event.location}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {event.attendeeIds.length} attending
                        {event.maxAttendees && ` / ${event.maxAttendees} max`}
                      </span>
                    </div>
                  </div>

                  <Button
                    size="sm"
                    variant={isAttending ? "outline" : "default"}
                    className="w-full"
                    onClick={() => handleRsvp(event)}
                    disabled={rsvping === event.id || (isFull && !isAttending)}
                  >
                    {rsvping === event.id
                      ? "Updating..."
                      : isAttending
                      ? "Cancel RSVP"
                      : isFull
                      ? "Event Full"
                      : "RSVP"}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
