"use client";

import React, { useEffect, useState } from "react";
import { collection, getDocs, query, orderBy, updateDoc, doc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { COLLECTIONS } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Users, Search, Shield, UserX, UserCheck, AlertTriangle } from "lucide-react";
import { formatDate, getInitials } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import type { User, UserRole } from "@/lib/types";
import { useAuth } from "@/contexts/AuthContext";

export default function AdminUsersPage() {
  const { user: currentUser, isAdmin } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [banReason, setBanReason] = useState("");
  const [newRole, setNewRole] = useState<UserRole>("resident");
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    getDocs(query(collection(db, COLLECTIONS.USERS), orderBy("createdAt", "desc")))
      .then((snap) => setUsers(snap.docs.map((d) => ({ uid: d.id, ...d.data() }) as User)))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleBanToggle = async (targetUser: User) => {
    if (!isAdmin) {
      toast({ title: "Only admins can ban/unban users", variant: "destructive" });
      return;
    }
    setActionLoading(true);
    try {
      const updates = targetUser.banned
        ? { banned: false, banReason: "" }
        : { banned: true, banReason: banReason.trim() || "Violation of community guidelines" };

      await updateDoc(doc(db, COLLECTIONS.USERS, targetUser.uid), updates);
      setUsers((prev) =>
        prev.map((u): User => u.uid === targetUser.uid ? { ...u, ...updates } : u)
      );
      toast({
        title: targetUser.banned ? "User unbanned" : "User banned",
        variant: "success",
      });
      setSelectedUser(null);
      setBanReason("");
    } catch {
      toast({ title: "Failed to update user", variant: "destructive" });
    } finally {
      setActionLoading(false);
    }
  };

  const handleRoleChange = async (targetUser: User, role: UserRole) => {
    if (!isAdmin) {
      toast({ title: "Only admins can change roles", variant: "destructive" });
      return;
    }
    if (targetUser.uid === currentUser?.uid) {
      toast({ title: "You cannot change your own role", variant: "destructive" });
      return;
    }
    setActionLoading(true);
    try {
      await updateDoc(doc(db, COLLECTIONS.USERS, targetUser.uid), { role });
      setUsers((prev) =>
        prev.map((u) => (u.uid === targetUser.uid ? { ...u, role } : u))
      );
      toast({ title: `Role updated to ${role}`, variant: "success" });
    } catch {
      toast({ title: "Failed to update role", variant: "destructive" });
    } finally {
      setActionLoading(false);
    }
  };

  const filtered = users.filter(
    (u) =>
      !search ||
      u.displayName?.toLowerCase().includes(search.toLowerCase()) ||
      u.email?.toLowerCase().includes(search.toLowerCase())
  );

  const ROLE_BADGE: Record<UserRole, "default" | "secondary" | "outline"> = {
    admin: "default",
    moderator: "secondary",
    resident: "outline",
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Users className="h-6 w-6" />
          User Management
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          {users.length} registered users
        </p>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search by name or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {loading ? (
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-16 bg-gray-100 rounded-lg animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((u) => (
            <Card key={u.uid} className={u.banned ? "border-red-200 bg-red-50/50" : ""}>
              <CardContent className="py-3 px-4">
                <div className="flex items-center gap-4">
                  <Avatar className="h-9 w-9 shrink-0">
                    <AvatarImage src={u.photoURL} />
                    <AvatarFallback className="text-xs">{getInitials(u.displayName || "U")}</AvatarFallback>
                  </Avatar>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm">{u.displayName}</span>
                      <Badge variant={ROLE_BADGE[u.role]} className="text-xs capitalize">{u.role}</Badge>
                      {u.banned && <Badge variant="destructive" className="text-xs">Banned</Badge>}
                      {u.reportCount > 5 && (
                        <Badge variant="warning" className="text-xs">
                          <AlertTriangle className="h-2.5 w-2.5 mr-1" />
                          {u.reportCount} reports
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {u.email}
                      {u.neighborhood && ` • ${u.neighborhood}`}
                      {u.createdAt && ` • Joined ${formatDate(u.createdAt.toDate())}`}
                    </p>
                    {u.banned && u.banReason && (
                      <p className="text-xs text-red-600 mt-0.5">Ban reason: {u.banReason}</p>
                    )}
                  </div>

                  {isAdmin && u.uid !== currentUser?.uid && (
                    <div className="flex items-center gap-2 shrink-0">
                      {/* Role selector */}
                      <Select
                        value={u.role}
                        onValueChange={(v) => handleRoleChange(u, v as UserRole)}
                        disabled={actionLoading}
                      >
                        <SelectTrigger className="h-8 w-32 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="resident">Resident</SelectItem>
                          <SelectItem value="moderator">Moderator</SelectItem>
                          <SelectItem value="admin">Admin</SelectItem>
                        </SelectContent>
                      </Select>

                      {/* Ban/unban */}
                      {u.banned ? (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 text-green-600 border-green-200"
                          onClick={() => handleBanToggle(u)}
                          disabled={actionLoading}
                        >
                          <UserCheck className="h-3.5 w-3.5 mr-1" />
                          Unban
                        </Button>
                      ) : (
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 text-red-600 border-red-200"
                              onClick={() => setSelectedUser(u)}
                            >
                              <UserX className="h-3.5 w-3.5 mr-1" />
                              Ban
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Ban User: {u.displayName}</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4">
                              <p className="text-sm text-muted-foreground">
                                Banning a user prevents them from logging in and posting content.
                                This action can be reversed.
                              </p>
                              <div className="space-y-1">
                                <Label htmlFor="banReason">Reason (optional)</Label>
                                <Textarea
                                  id="banReason"
                                  placeholder="Reason for ban..."
                                  value={banReason}
                                  onChange={(e) => setBanReason(e.target.value)}
                                  rows={3}
                                />
                              </div>
                              <div className="flex gap-2">
                                <Button
                                  variant="destructive"
                                  onClick={() => handleBanToggle(u)}
                                  disabled={actionLoading}
                                >
                                  <UserX className="h-4 w-4 mr-2" />
                                  Confirm Ban
                                </Button>
                              </div>
                            </div>
                          </DialogContent>
                        </Dialog>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}

          {filtered.length === 0 && (
            <p className="text-center py-8 text-muted-foreground">No users found.</p>
          )}
        </div>
      )}
    </div>
  );
}
