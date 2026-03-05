"use client";

import React, { useEffect, useState } from "react";
import { collection, getDocs, query, where, orderBy } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { COLLECTIONS } from "@/lib/constants";
import { updateAnnouncement, updateListing } from "@/lib/firestore";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CheckCircle2, XCircle, Eye, FileText, Clock, ShoppingBag } from "lucide-react";
import { formatRelativeTime, truncate } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import type { Announcement, MarketplaceListing } from "@/lib/types";

export default function ContentReviewPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [listings, setListings] = useState<MarketplaceListing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getDocs(
        query(
          collection(db, COLLECTIONS.ANNOUNCEMENTS),
          where("status", "==", "pending"),
          orderBy("createdAt", "desc")
        )
      ),
      getDocs(
        query(
          collection(db, COLLECTIONS.MARKETPLACE),
          where("status", "==", "pending"),
          orderBy("createdAt", "desc")
        )
      ),
    ])
      .then(([annSnap, listSnap]) => {
        setAnnouncements(annSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as Announcement));
        setListings(listSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as MarketplaceListing));
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleAnnouncementAction = async (
    id: string,
    action: "approved" | "rejected"
  ) => {
    try {
      await updateAnnouncement(id, { status: action });
      setAnnouncements((prev) => prev.filter((a) => a.id !== id));
      toast({
        title: action === "approved" ? "Announcement approved!" : "Announcement rejected",
        variant: action === "approved" ? "success" : "default",
      });
    } catch {
      toast({ title: "Failed to update", variant: "destructive" });
    }
  };

  const handleListingAction = async (id: string, action: "approved" | "rejected") => {
    try {
      await updateListing(id, { status: action });
      setListings((prev) => prev.filter((l) => l.id !== id));
      toast({
        title: action === "approved" ? "Listing approved!" : "Listing rejected",
        variant: action === "approved" ? "success" : "default",
      });
    } catch {
      toast({ title: "Failed to update", variant: "destructive" });
    }
  };

  const totalPending = announcements.length + listings.length;

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <FileText className="h-6 w-6" />
          Content Review
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          Review and approve or reject user-submitted content
        </p>
      </div>

      {totalPending === 0 && !loading ? (
        <Card>
          <CardContent className="pt-12 pb-12 text-center">
            <CheckCircle2 className="h-12 w-12 mx-auto mb-3 text-green-400" />
            <h3 className="font-semibold">All caught up!</h3>
            <p className="text-muted-foreground text-sm mt-1">No content pending review.</p>
          </CardContent>
        </Card>
      ) : (
        <Tabs defaultValue="announcements">
          <TabsList>
            <TabsTrigger value="announcements" className="flex items-center gap-2">
              <FileText className="h-3.5 w-3.5" />
              Announcements
              {announcements.length > 0 && (
                <Badge variant="warning" className="ml-1 text-xs">{announcements.length}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="listings" className="flex items-center gap-2">
              <ShoppingBag className="h-3.5 w-3.5" />
              Marketplace
              {listings.length > 0 && (
                <Badge variant="warning" className="ml-1 text-xs">{listings.length}</Badge>
              )}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="announcements" className="space-y-4 mt-4">
            {loading ? (
              [...Array(3)].map((_, i) => (
                <div key={i} className="h-32 bg-gray-100 rounded-lg animate-pulse" />
              ))
            ) : announcements.length === 0 ? (
              <p className="text-center py-8 text-muted-foreground">No pending announcements.</p>
            ) : (
              announcements.map((announcement) => (
                <Card key={announcement.id}>
                  <CardContent className="pt-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <Badge variant="warning" className="text-xs">Pending</Badge>
                          <Badge variant="secondary" className="text-xs capitalize">
                            {announcement.authorRole}
                          </Badge>
                        </div>
                        <h3 className="font-semibold">{announcement.title}</h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          {truncate(announcement.content, 200)}
                        </p>
                        <div className="text-xs text-muted-foreground mt-2">
                          By {announcement.authorName} •{" "}
                          {formatRelativeTime(announcement.createdAt.toDate())}
                        </div>
                      </div>
                      <div className="flex flex-col gap-2 shrink-0">
                        <Button
                          size="sm"
                          variant="default"
                          className="bg-green-600 hover:bg-green-700"
                          onClick={() => handleAnnouncementAction(announcement.id, "approved")}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-red-600 border-red-200 hover:bg-red-50"
                          onClick={() => handleAnnouncementAction(announcement.id, "rejected")}
                        >
                          <XCircle className="h-3.5 w-3.5 mr-1.5" />
                          Reject
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="listings" className="space-y-4 mt-4">
            {loading ? (
              [...Array(3)].map((_, i) => (
                <div key={i} className="h-32 bg-gray-100 rounded-lg animate-pulse" />
              ))
            ) : listings.length === 0 ? (
              <p className="text-center py-8 text-muted-foreground">No pending listings.</p>
            ) : (
              listings.map((listing) => (
                <Card key={listing.id}>
                  <CardContent className="pt-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <Badge variant="warning" className="text-xs">Pending</Badge>
                          <Badge variant="outline" className="text-xs capitalize">
                            {listing.category}
                          </Badge>
                          {listing.isFree ? (
                            <Badge variant="success" className="text-xs">Free</Badge>
                          ) : listing.price ? (
                            <span className="text-sm font-bold">${listing.price}</span>
                          ) : null}
                        </div>
                        <h3 className="font-semibold">{listing.title}</h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          {truncate(listing.description, 200)}
                        </p>
                        <div className="text-xs text-muted-foreground mt-2">
                          By {listing.authorName} •{" "}
                          {formatRelativeTime(listing.createdAt.toDate())}
                        </div>
                      </div>
                      <div className="flex flex-col gap-2 shrink-0">
                        <Button
                          size="sm"
                          className="bg-green-600 hover:bg-green-700"
                          onClick={() => handleListingAction(listing.id, "approved")}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-red-600 border-red-200 hover:bg-red-50"
                          onClick={() => handleListingAction(listing.id, "rejected")}
                        >
                          <XCircle className="h-3.5 w-3.5 mr-1.5" />
                          Reject
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
