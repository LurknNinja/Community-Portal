"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ShoppingBag, Plus, Search, Tag, Eye, Heart, Filter } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { getListings } from "@/lib/firestore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatRelativeTime, formatCurrency, truncate } from "@/lib/utils";
import { MARKETPLACE_CATEGORIES } from "@/lib/constants";
import type { MarketplaceListing, MarketplaceCategory } from "@/lib/types";

const CATEGORY_COLORS: Record<string, string> = {
  for_sale: "bg-blue-100 text-blue-800",
  wanted: "bg-purple-100 text-purple-800",
  free: "bg-green-100 text-green-800",
  services: "bg-orange-100 text-orange-800",
  housing: "bg-yellow-100 text-yellow-800",
  lost_found: "bg-red-100 text-red-800",
};

const CONDITION_LABELS: Record<string, string> = {
  new: "New",
  like_new: "Like New",
  good: "Good",
  fair: "Fair",
  poor: "Poor",
};

export default function MarketplacePage() {
  const { user } = useAuth();
  const [listings, setListings] = useState<MarketplaceListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  useEffect(() => {
    getListings({ limit: 60 })
      .then(({ items }) => setListings(items))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filtered = listings.filter((l) => {
    const matchSearch =
      !search ||
      l.title.toLowerCase().includes(search.toLowerCase()) ||
      l.description.toLowerCase().includes(search.toLowerCase());
    const matchCat = selectedCategory === "all" || l.category === selectedCategory;
    return matchSearch && matchCat;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <ShoppingBag className="h-6 w-6 text-orange-500" />
            Community Marketplace
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Buy, sell, trade, and give away items with your neighbors
          </p>
        </div>
        {user && (
          <Button asChild>
            <Link href="/marketplace/new">
              <Plus className="h-4 w-4 mr-2" />
              List Item
            </Link>
          </Button>
        )}
      </div>

      {/* Info banner */}
      <div className="rounded-lg bg-orange-50 border border-orange-200 p-3 text-sm text-orange-800 flex gap-2">
        <Tag className="h-4 w-4 mt-0.5 shrink-0" />
        <p>Listings are reviewed before going live. Always meet in public places for transactions.</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search listings..."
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
          {MARKETPLACE_CATEGORIES.map((cat) => (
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
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-56 rounded-lg bg-gray-200 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <ShoppingBag className="h-10 w-10 mx-auto mb-3 opacity-20" />
          <p className="font-medium">No listings found</p>
          <p className="text-sm mt-1">
            {search || selectedCategory !== "all"
              ? "Try adjusting your filters."
              : "Be the first to list something!"}
          </p>
          {user && (
            <Button asChild className="mt-4">
              <Link href="/marketplace/new">Create Listing</Link>
            </Button>
          )}
        </div>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">{filtered.length} listing{filtered.length !== 1 ? "s" : ""}</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filtered.map((listing) => (
              <Link key={listing.id} href={`/marketplace/${listing.id}`}>
                <Card className="overflow-hidden hover:shadow-md transition-shadow cursor-pointer h-full">
                  {/* Image */}
                  <div className="h-44 bg-gray-100 relative overflow-hidden">
                    {listing.imageUrls.length > 0 ? (
                      <img
                        src={listing.imageUrls[0]}
                        alt={listing.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <ShoppingBag className="h-10 w-10 text-gray-300" />
                      </div>
                    )}
                    <div className="absolute top-2 left-2">
                      <span
                        className={`text-xs font-medium px-2 py-0.5 rounded-full ${CATEGORY_COLORS[listing.category]}`}
                      >
                        {MARKETPLACE_CATEGORIES.find((c) => c.value === listing.category)?.label}
                      </span>
                    </div>
                    {listing.imageUrls.length > 1 && (
                      <div className="absolute bottom-2 right-2 bg-black/60 text-white text-xs px-1.5 py-0.5 rounded">
                        +{listing.imageUrls.length - 1}
                      </div>
                    )}
                  </div>

                  <CardContent className="pt-3 pb-3">
                    <h3 className="font-semibold text-sm line-clamp-1">{listing.title}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                      {truncate(listing.description, 80)}
                    </p>

                    <div className="flex items-center justify-between mt-2">
                      <span className="font-bold text-lg">
                        {listing.isFree ? (
                          <span className="text-green-600">Free</span>
                        ) : listing.price ? (
                          formatCurrency(listing.price)
                        ) : (
                          "Contact"
                        )}
                      </span>
                      {listing.condition && (
                        <Badge variant="outline" className="text-xs">
                          {CONDITION_LABELS[listing.condition]}
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                      <span>{listing.authorName}</span>
                      <span>•</span>
                      <span>{formatRelativeTime(listing.createdAt.toDate())}</span>
                    </div>

                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Eye className="h-3 w-3" />
                        {listing.viewCount}
                      </span>
                      <span className="flex items-center gap-1">
                        <Heart className="h-3 w-3" />
                        {listing.savedBy.length}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
