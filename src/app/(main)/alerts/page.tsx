"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Plus, Bell, CheckCircle2, Clock } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { getActiveAlerts, deactivateAlert, createAlert } from "@/lib/firestore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { formatRelativeTime } from "@/lib/utils";
import { ALERT_SEVERITY_CONFIG } from "@/lib/constants";
import type { Alert, AlertSeverity } from "@/lib/types";
import { toast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

export default function AlertsPage() {
  const { user, isModerator } = useAuth();
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);

  // New alert form
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [severity, setSeverity] = useState<AlertSeverity>("info");
  const [contactInfo, setContactInfo] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchAlerts();
  }, []);

  async function fetchAlerts() {
    try {
      const data = await getActiveAlerts();
      setAlerts(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const handleDeactivate = async (alertId: string) => {
    try {
      await deactivateAlert(alertId);
      setAlerts((prev) => prev.filter((a) => a.id !== alertId));
      toast({ title: "Alert deactivated", variant: "success" });
    } catch {
      toast({ title: "Failed to deactivate alert", variant: "destructive" });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim() || !user) return;

    setSubmitting(true);
    try {
      await createAlert({
        title: title.trim(),
        content: content.trim(),
        severity,
        authorId: user.uid,
        authorName: user.displayName || "Admin",
        active: true,
        contactInfo: contactInfo.trim() || undefined,
      });

      toast({ title: "Alert published!", description: "All residents will be notified.", variant: "success" });
      setDialogOpen(false);
      setTitle("");
      setContent("");
      setSeverity("info");
      setContactInfo("");
      fetchAlerts();
    } catch {
      toast({ title: "Failed to publish alert", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <AlertTriangle className="h-6 w-6 text-orange-500" />
            Community Alerts
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Important safety and emergency notifications for residents
          </p>
        </div>
        {isModerator && (
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="destructive">
                <Plus className="h-4 w-4 mr-2" />
                Issue Alert
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Issue Community Alert</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1">
                  <Label>Severity</Label>
                  <Select value={severity} onValueChange={(v) => setSeverity(v as AlertSeverity)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="info">Info — General information</SelectItem>
                      <SelectItem value="warning">Warning — Action may be needed</SelectItem>
                      <SelectItem value="emergency">Emergency — Immediate action required</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="alertTitle">Alert Title *</Label>
                  <Input
                    id="alertTitle"
                    placeholder="e.g., Water outage in North End"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    maxLength={120}
                    required
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="alertContent">Details *</Label>
                  <Textarea
                    id="alertContent"
                    placeholder="Describe the situation, affected areas, and what residents should do..."
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    rows={5}
                    required
                    className="resize-none"
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="contactInfo">Contact Info (optional)</Label>
                  <Input
                    id="contactInfo"
                    placeholder="e.g., Call 555-0100 for updates"
                    value={contactInfo}
                    onChange={(e) => setContactInfo(e.target.value)}
                  />
                </div>

                <div className="flex gap-3">
                  <Button
                    type="submit"
                    variant="destructive"
                    disabled={submitting || !title.trim() || !content.trim()}
                  >
                    {submitting && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                    Publish Alert
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                    Cancel
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Alerts List */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-28 rounded-lg bg-gray-200 animate-pulse" />
          ))}
        </div>
      ) : alerts.length === 0 ? (
        <Card>
          <CardContent className="pt-12 pb-12 text-center">
            <CheckCircle2 className="h-12 w-12 mx-auto mb-3 text-green-400" />
            <h3 className="font-semibold text-lg">All Clear</h3>
            <p className="text-muted-foreground text-sm mt-1">
              No active alerts at this time. Your community is safe.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          <p className="text-sm font-medium text-muted-foreground">
            {alerts.length} active alert{alerts.length !== 1 ? "s" : ""}
          </p>
          {alerts.map((alert) => {
            const config = ALERT_SEVERITY_CONFIG[alert.severity];
            return (
              <div key={alert.id} className={`rounded-xl border-2 p-5 ${config.color}`}>
                <div className="flex items-start gap-4">
                  <AlertTriangle className={`h-6 w-6 mt-0.5 shrink-0 ${config.iconColor}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div>
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${config.badgeColor}`}>
                            {config.label.toUpperCase()}
                          </span>
                          <span className="text-xs opacity-70 flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatRelativeTime(alert.createdAt.toDate())}
                          </span>
                        </div>
                        <h3 className="font-bold text-lg">{alert.title}</h3>
                      </div>
                      {isModerator && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDeactivate(alert.id)}
                          className="shrink-0"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                          Deactivate
                        </Button>
                      )}
                    </div>

                    <p className="mt-2 leading-relaxed">{alert.content}</p>

                    {alert.contactInfo && (
                      <div className="mt-3 p-2 rounded-md bg-white/50 text-sm font-medium">
                        📞 {alert.contactInfo}
                      </div>
                    )}

                    {alert.affectedAreas && alert.affectedAreas.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        <span className="text-xs font-medium">Affected areas:</span>
                        {alert.affectedAreas.map((area) => (
                          <Badge key={area} variant="outline" className="text-xs">
                            {area}
                          </Badge>
                        ))}
                      </div>
                    )}

                    <p className="text-xs opacity-60 mt-2">
                      Issued by {alert.authorName}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Info Box */}
      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="pt-4 pb-4">
          <div className="flex gap-3">
            <Bell className="h-5 w-5 text-blue-500 shrink-0" />
            <div className="text-sm text-blue-800">
              <p className="font-semibold">Stay Informed</p>
              <p className="mt-0.5">
                Enable email notifications in your profile settings to receive alerts instantly.
                For life-threatening emergencies, always call 911 first.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
