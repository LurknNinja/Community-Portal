"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { createListing } from "@/lib/firestore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertTriangle, Loader2, ShoppingBag, ArrowLeft, Info } from "lucide-react";
import { MARKETPLACE_CATEGORIES } from "@/lib/constants";
import { toast } from "@/hooks/use-toast";
import type { MarketplaceCategory } from "@/lib/types";

const CONDITIONS = [
  { value: "new", label: "New — Never used" },
  { value: "like_new", label: "Like New — Used once or twice" },
  { value: "good", label: "Good — Light wear" },
  { value: "fair", label: "Fair — Visible wear" },
  { value: "poor", label: "Poor — Heavy wear or damage" },
];

export default function NewListingPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<MarketplaceCategory>("for_sale");
  const [isFree, setIsFree] = useState(false);
  const [price, setPrice] = useState("");
  const [condition, setCondition] = useState("good");
  const [phone, setPhone] = useState(user?.phone || "");
  const [neighborhood, setNeighborhood] = useState(user?.neighborhood || "");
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
      await createListing({
        title: title.trim(),
        description: description.trim(),
        category,
        isFree: isFree || category === "free",
        price: !isFree && price ? parseFloat(price) : undefined,
        condition: condition as MarketplaceListing["condition"],
        imageUrls: [],
        authorId: user.uid,
        authorName: user.displayName || "Community Member",
        authorPhone: phone.trim() || undefined,
        status: "pending",
        sold: false,
        neighborhood: neighborhood.trim() || undefined,
        tags: [],
      });

      toast({
        title: "Listing submitted!",
        description: "Your listing will appear once approved by a moderator.",
        variant: "success",
      });
      router.push("/marketplace");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to submit listing");
    } finally {
      setLoading(false);
    }
  };

  const needsCondition = !["services", "housing", "lost_found", "free"].includes(category);
  const needsPrice = !["wanted", "lost_found", "free"].includes(category) && !isFree;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="ghost" size="icon">
          <Link href="/marketplace"><ArrowLeft className="h-4 w-4" /></Link>
        </Button>
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-orange-500" />
            Create Listing
          </h1>
          <p className="text-sm text-muted-foreground">List something for sale, free, or swap</p>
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

          <div className="rounded-md bg-blue-50 border border-blue-200 p-3 text-sm text-blue-800 mb-4 flex gap-2">
            <Info className="h-4 w-4 mt-0.5 shrink-0" />
            <p>Listings are reviewed before going live. Never share personal financial information with buyers.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <Label>Category *</Label>
              <Select value={category} onValueChange={(v) => {
                setCategory(v as MarketplaceCategory);
                if (v === "free") setIsFree(true);
              }}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MARKETPLACE_CATEGORIES.map((cat) => (
                    <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="title">Title *</Label>
              <Input
                id="title"
                placeholder="e.g., Black & Decker Drill — Excellent Condition"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={120}
                required
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                placeholder="Describe the item, its condition, and any relevant details..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={5}
                maxLength={2000}
                required
                className="resize-none"
              />
            </div>

            {needsCondition && (
              <div className="space-y-1">
                <Label>Condition</Label>
                <Select value={condition} onValueChange={setCondition}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CONDITIONS.map((c) => (
                      <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-3">
              {category !== "free" && category !== "lost_found" && (
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="isFree"
                    checked={isFree}
                    onChange={(e) => setIsFree(e.target.checked)}
                    className="h-4 w-4 rounded"
                  />
                  <Label htmlFor="isFree">Offering for free</Label>
                </div>
              )}

              {needsPrice && (
                <div className="space-y-1">
                  <Label htmlFor="price">Price ($)</Label>
                  <Input
                    id="price"
                    type="number"
                    placeholder="0.00"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    min="0"
                    step="0.01"
                  />
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="neighborhood">Neighborhood (optional)</Label>
                <Input
                  id="neighborhood"
                  placeholder="e.g., North End"
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="phone">Contact Phone (optional)</Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="555-0100"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <Button type="submit" disabled={loading || !title.trim() || !description.trim()}>
                {loading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                Submit for Review
              </Button>
              <Button asChild variant="outline">
                <Link href="/marketplace">Cancel</Link>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

// Need type for listing
type MarketplaceListing = {
  condition?: "new" | "like_new" | "good" | "fair" | "poor";
};
