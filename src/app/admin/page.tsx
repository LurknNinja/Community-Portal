"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  FileText,
  AlertOctagon,
  CheckCircle2,
  Clock,
  TrendingUp,
  AlertTriangle,
  BarChart3,
  ShoppingBag,
  Lightbulb,
  MessageSquare,
} from "lucide-react";
import { collection, getDocs, query, where, orderBy, limit } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { COLLECTIONS } from "@/lib/constants";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatRelativeTime } from "@/lib/utils";

interface Stats {
  totalUsers: number;
  pendingContent: number;
  activeAlerts: number;
  pendingReports: number;
  totalPosts: number;
  totalListings: number;
}

export default function AdminOverviewPage() {
  const [stats, setStats] = useState<Stats>({
    totalUsers: 0,
    pendingContent: 0,
    activeAlerts: 0,
    pendingReports: 0,
    totalPosts: 0,
    totalListings: 0,
  });
  const [recentReports, setRecentReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getDocs(collection(db, COLLECTIONS.USERS)),
      getDocs(query(collection(db, COLLECTIONS.ANNOUNCEMENTS), where("status", "==", "pending"))),
      getDocs(query(collection(db, COLLECTIONS.MARKETPLACE), where("status", "==", "pending"))),
      getDocs(query(collection(db, COLLECTIONS.ALERTS), where("active", "==", true))),
      getDocs(query(collection(db, COLLECTIONS.REPORTS), where("status", "==", "pending"))),
      getDocs(collection(db, COLLECTIONS.FORUM_POSTS)),
      getDocs(collection(db, COLLECTIONS.MARKETPLACE)),
      getDocs(query(collection(db, COLLECTIONS.REPORTS), orderBy("createdAt", "desc"), limit(5))),
    ]).then(([users, pendingAnn, pendingList, alerts, reports, posts, listings, recentReps]) => {
      setStats({
        totalUsers: users.size,
        pendingContent: pendingAnn.size + pendingList.size,
        activeAlerts: alerts.size,
        pendingReports: reports.size,
        totalPosts: posts.size,
        totalListings: listings.size,
      });
      setRecentReports(recentReps.docs.map((d) => ({ id: d.id, ...d.data() })));
    }).catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const statCards = [
    {
      label: "Total Users",
      value: stats.totalUsers,
      icon: Users,
      color: "text-blue-600",
      bg: "bg-blue-50",
      href: "/admin/users",
    },
    {
      label: "Pending Review",
      value: stats.pendingContent,
      icon: Clock,
      color: "text-yellow-600",
      bg: "bg-yellow-50",
      href: "/admin/content",
      alert: stats.pendingContent > 0,
    },
    {
      label: "Active Alerts",
      value: stats.activeAlerts,
      icon: AlertTriangle,
      color: "text-red-600",
      bg: "bg-red-50",
      href: "/alerts",
      alert: stats.activeAlerts > 0,
    },
    {
      label: "Open Reports",
      value: stats.pendingReports,
      icon: AlertOctagon,
      color: "text-orange-600",
      bg: "bg-orange-50",
      href: "/admin/moderation",
      alert: stats.pendingReports > 0,
    },
    {
      label: "Forum Posts",
      value: stats.totalPosts,
      icon: MessageSquare,
      color: "text-purple-600",
      bg: "bg-purple-50",
      href: "/forum",
    },
    {
      label: "Marketplace",
      value: stats.totalListings,
      icon: ShoppingBag,
      color: "text-orange-600",
      bg: "bg-orange-50",
      href: "/marketplace",
    },
  ];

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <BarChart3 className="h-6 w-6" />
          Admin Overview
        </h1>
        <p className="text-muted-foreground text-sm mt-1">Monitor and manage your community portal</p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.label} href={card.href}>
              <Card className={`hover:shadow-md transition-shadow cursor-pointer ${card.alert ? "ring-2 ring-orange-300" : ""}`}>
                <CardContent className="pt-4 pb-4">
                  <div className="flex items-center gap-3">
                    <div className={`h-10 w-10 rounded-lg ${card.bg} flex items-center justify-center shrink-0`}>
                      <Icon className={`h-5 w-5 ${card.color}`} />
                    </div>
                    <div>
                      <div className={`text-2xl font-bold ${card.alert ? "text-orange-600" : ""}`}>
                        {loading ? "..." : card.value}
                      </div>
                      <div className="text-xs text-muted-foreground">{card.label}</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Quick actions */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button asChild variant="outline" className="w-full justify-start">
              <Link href="/admin/content">
                <Clock className="h-4 w-4 mr-2 text-yellow-500" />
                Review Pending Content
                {stats.pendingContent > 0 && (
                  <Badge variant="warning" className="ml-auto">{stats.pendingContent}</Badge>
                )}
              </Link>
            </Button>
            <Button asChild variant="outline" className="w-full justify-start">
              <Link href="/admin/moderation">
                <AlertOctagon className="h-4 w-4 mr-2 text-orange-500" />
                Review Reports
                {stats.pendingReports > 0 && (
                  <Badge variant="warning" className="ml-auto">{stats.pendingReports}</Badge>
                )}
              </Link>
            </Button>
            <Button asChild variant="outline" className="w-full justify-start">
              <Link href="/admin/users">
                <Users className="h-4 w-4 mr-2 text-blue-500" />
                Manage Users
              </Link>
            </Button>
            <Button asChild variant="outline" className="w-full justify-start">
              <Link href="/alerts">
                <AlertTriangle className="h-4 w-4 mr-2 text-red-500" />
                Manage Alerts
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <AlertOctagon className="h-4 w-4 text-orange-500" />
              Recent Reports
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="h-10 bg-gray-100 rounded animate-pulse" />
                ))}
              </div>
            ) : recentReports.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground text-sm">
                <CheckCircle2 className="h-6 w-6 mx-auto mb-2 text-green-400" />
                No pending reports
              </div>
            ) : (
              <div className="space-y-2">
                {recentReports.map((report: any) => (
                  <div key={report.id} className="flex items-center justify-between gap-2 text-sm">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{report.reason}</p>
                      <p className="text-xs text-muted-foreground capitalize">
                        {report.targetType?.replace("_", " ")} •{" "}
                        {report.createdAt && formatRelativeTime(report.createdAt.toDate())}
                      </p>
                    </div>
                    <Badge
                      variant={
                        report.status === "pending"
                          ? "warning"
                          : report.status === "resolved"
                          ? "success"
                          : "outline"
                      }
                      className="text-xs shrink-0"
                    >
                      {report.status}
                    </Badge>
                  </div>
                ))}
                <Button asChild variant="outline" size="sm" className="w-full mt-2">
                  <Link href="/admin/moderation">View All Reports</Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
