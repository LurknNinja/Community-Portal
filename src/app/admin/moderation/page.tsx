"use client";

import React, { useEffect, useState } from "react";
import {
  collection,
  getDocs,
  query,
  where,
  orderBy,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { COLLECTIONS } from "@/lib/constants";
import { resolveReport } from "@/lib/firestore";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { AlertOctagon, CheckCircle2, XCircle, Eye, AlertTriangle } from "lucide-react";
import { formatRelativeTime } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import type { Report } from "@/lib/types";

export default function ModerationPage() {
  const { user } = useAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("pending");
  const [resolution, setResolution] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchReports(activeTab);
  }, [activeTab]);

  async function fetchReports(status: string) {
    setLoading(true);
    try {
      const q = query(
        collection(db, COLLECTIONS.REPORTS),
        where("status", "==", status),
        orderBy("createdAt", "desc")
      );
      const snap = await getDocs(q);
      setReports(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Report));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const handleResolve = async (
    report: Report,
    status: "resolved" | "dismissed",
    res: string
  ) => {
    if (!user) return;
    setActionLoading(true);
    try {
      await resolveReport(report.id, user.uid, res || "No additional notes", status);
      setReports((prev) => prev.filter((r) => r.id !== report.id));
      toast({
        title: status === "resolved" ? "Report resolved" : "Report dismissed",
        variant: "success",
      });
      setResolution("");
    } catch {
      toast({ title: "Failed to update report", variant: "destructive" });
    } finally {
      setActionLoading(false);
    }
  };

  const TARGET_TYPE_LABEL: Record<string, string> = {
    user: "User",
    announcement: "Announcement",
    forum_post: "Forum Post",
    comment: "Comment",
    listing: "Marketplace Listing",
    event: "Event",
    project: "Project",
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <AlertOctagon className="h-6 w-6" />
          Content Moderation
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          Review and resolve community reports
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="pending">Pending</TabsTrigger>
          <TabsTrigger value="resolved">Resolved</TabsTrigger>
          <TabsTrigger value="dismissed">Dismissed</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="mt-4 space-y-3">
          {loading ? (
            [...Array(3)].map((_, i) => (
              <div key={i} className="h-28 bg-gray-100 rounded-lg animate-pulse" />
            ))
          ) : reports.length === 0 ? (
            <Card>
              <CardContent className="pt-12 pb-12 text-center">
                <CheckCircle2 className="h-10 w-10 mx-auto mb-3 text-green-400" />
                <p className="font-medium">No {activeTab} reports</p>
              </CardContent>
            </Card>
          ) : (
            reports.map((report) => (
              <Card key={report.id} className="border-l-4 border-l-orange-400">
                <CardContent className="pt-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <Badge variant="warning" className="text-xs capitalize">
                          {TARGET_TYPE_LABEL[report.targetType] || report.targetType}
                        </Badge>
                        <Badge
                          variant={
                            report.status === "pending"
                              ? "warning"
                              : report.status === "resolved"
                              ? "success"
                              : "outline"
                          }
                          className="text-xs"
                        >
                          {report.status}
                        </Badge>
                      </div>
                      <h3 className="font-semibold text-sm">{report.reason}</h3>
                      {report.details && (
                        <p className="text-sm text-muted-foreground mt-1">{report.details}</p>
                      )}
                      <div className="text-xs text-muted-foreground mt-2">
                        Reported by {report.reporterName} •{" "}
                        {report.createdAt && formatRelativeTime(report.createdAt.toDate())}
                      </div>
                      {report.resolution && (
                        <div className="mt-2 text-xs text-muted-foreground bg-gray-50 rounded p-2">
                          Resolution: {report.resolution}
                        </div>
                      )}
                    </div>

                    {report.status === "pending" && (
                      <div className="flex flex-col gap-2 shrink-0">
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button size="sm" className="bg-green-600 hover:bg-green-700">
                              <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
                              Resolve
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Resolve Report</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4">
                              <div className="rounded-md bg-orange-50 border border-orange-200 p-3 text-sm">
                                <p className="font-medium">{report.reason}</p>
                                {report.details && (
                                  <p className="text-muted-foreground mt-1">{report.details}</p>
                                )}
                              </div>
                              <div className="space-y-1">
                                <Label htmlFor="resolution">Resolution Notes</Label>
                                <Textarea
                                  id="resolution"
                                  placeholder="Describe the action taken..."
                                  value={resolution}
                                  onChange={(e) => setResolution(e.target.value)}
                                  rows={3}
                                />
                              </div>
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  className="bg-green-600 hover:bg-green-700"
                                  onClick={() => handleResolve(report, "resolved", resolution)}
                                  disabled={actionLoading}
                                >
                                  Mark Resolved
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleResolve(report, "dismissed", resolution)}
                                  disabled={actionLoading}
                                >
                                  Dismiss
                                </Button>
                              </div>
                            </div>
                          </DialogContent>
                        </Dialog>

                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleResolve(report, "dismissed", "Dismissed without action")}
                          disabled={actionLoading}
                        >
                          <XCircle className="h-3.5 w-3.5 mr-1.5" />
                          Dismiss
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
