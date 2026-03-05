import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  serverTimestamp,
  increment,
  arrayUnion,
  arrayRemove,
  DocumentSnapshot,
  QueryDocumentSnapshot,
  Timestamp,
  writeBatch,
  runTransaction,
} from "firebase/firestore";
import { db } from "./firebase";
import { COLLECTIONS, RATE_LIMITS } from "./constants";
import type {
  User,
  Announcement,
  Alert,
  Event,
  MarketplaceListing,
  CommunityProject,
  ForumPost,
  Comment,
  Report,
  FilterParams,
} from "./types";

// ─── User Operations ──────────────────────────────────────────────────────────

export async function getUser(uid: string): Promise<User | null> {
  const docRef = doc(db, COLLECTIONS.USERS, uid);
  const snapshot = await getDoc(docRef);
  if (!snapshot.exists()) return null;
  return { uid: snapshot.id, ...snapshot.data() } as User;
}

export async function createUser(uid: string, data: Partial<User>): Promise<void> {
  const docRef = doc(db, COLLECTIONS.USERS, uid);
  await updateDoc(docRef, {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }).catch(async () => {
    // Doc doesn't exist, create it
    const { setDoc } = await import("firebase/firestore");
    await setDoc(docRef, {
      uid,
      role: "resident",
      verified: false,
      banned: false,
      postCount: 0,
      reportCount: 0,
      notificationPreferences: {
        emailAlerts: true,
        emailAnnouncements: true,
        emailEvents: false,
        emailMarketplace: false,
        pushEnabled: false,
      },
      ...data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });
}

export async function updateUser(uid: string, data: Partial<User>): Promise<void> {
  const docRef = doc(db, COLLECTIONS.USERS, uid);
  await updateDoc(docRef, { ...data, updatedAt: serverTimestamp() });
}

export async function getUsers(params: {
  limit?: number;
  startAfter?: QueryDocumentSnapshot;
  role?: string;
  search?: string;
}): Promise<{ users: User[]; lastDoc: QueryDocumentSnapshot | null }> {
  let q = query(
    collection(db, COLLECTIONS.USERS),
    orderBy("createdAt", "desc"),
    limit(params.limit || 20)
  );

  if (params.role) {
    q = query(q, where("role", "==", params.role));
  }
  if (params.startAfter) {
    q = query(q, startAfter(params.startAfter));
  }

  const snapshot = await getDocs(q);
  const users = snapshot.docs.map(
    (d) => ({ uid: d.id, ...d.data() }) as User
  );
  const lastDoc =
    snapshot.docs.length > 0 ? snapshot.docs[snapshot.docs.length - 1] : null;
  return { users, lastDoc };
}

// ─── Rate Limiting ────────────────────────────────────────────────────────────

export async function checkRateLimit(
  userId: string,
  action: string
): Promise<{ allowed: boolean; remaining: number }> {
  const rateLimitRef = doc(db, COLLECTIONS.RATE_LIMITS, `${userId}_${action}`);
  const snapshot = await getDoc(rateLimitRef);

  const now = new Date();
  const hourAgo = new Date(now.getTime() - 60 * 60 * 1000);

  if (!snapshot.exists()) {
    await updateDoc(rateLimitRef, {
      count: 1,
      windowStart: serverTimestamp(),
      userId,
      action,
    }).catch(async () => {
      const { setDoc } = await import("firebase/firestore");
      await setDoc(rateLimitRef, {
        count: 1,
        windowStart: serverTimestamp(),
        userId,
        action,
      });
    });
    return { allowed: true, remaining: RATE_LIMITS.POSTS_PER_HOUR - 1 };
  }

  const data = snapshot.data();
  const windowStart = data.windowStart?.toDate();

  if (!windowStart || windowStart < hourAgo) {
    await updateDoc(rateLimitRef, {
      count: 1,
      windowStart: serverTimestamp(),
    });
    return { allowed: true, remaining: RATE_LIMITS.POSTS_PER_HOUR - 1 };
  }

  const maxAllowed =
    action === "post" ? RATE_LIMITS.POSTS_PER_HOUR : RATE_LIMITS.COMMENTS_PER_HOUR;

  if (data.count >= maxAllowed) {
    return { allowed: false, remaining: 0 };
  }

  await updateDoc(rateLimitRef, { count: increment(1) });
  return { allowed: true, remaining: maxAllowed - data.count - 1 };
}

// ─── Announcements ────────────────────────────────────────────────────────────

export async function getAnnouncements(
  params: FilterParams & { limit?: number; startAfterDoc?: DocumentSnapshot }
): Promise<{ items: Announcement[]; lastDoc: QueryDocumentSnapshot | null }> {
  let q = query(
    collection(db, COLLECTIONS.ANNOUNCEMENTS),
    where("status", "==", "approved"),
    orderBy("pinned", "desc"),
    orderBy("createdAt", "desc"),
    limit(params.limit || 20)
  );

  if (params.startAfterDoc) {
    q = query(q, startAfter(params.startAfterDoc));
  }

  const snapshot = await getDocs(q);
  const items = snapshot.docs.map(
    (d) => ({ id: d.id, ...d.data() }) as Announcement
  );
  const lastDoc =
    snapshot.docs.length > 0 ? snapshot.docs[snapshot.docs.length - 1] : null;
  return { items, lastDoc };
}

export async function createAnnouncement(
  data: Omit<Announcement, "id" | "createdAt" | "updatedAt" | "viewCount">
): Promise<string> {
  const docRef = await addDoc(collection(db, COLLECTIONS.ANNOUNCEMENTS), {
    ...data,
    viewCount: 0,
    status: data.authorRole === "resident" ? "pending" : "approved",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function updateAnnouncement(
  id: string,
  data: Partial<Announcement>
): Promise<void> {
  const docRef = doc(db, COLLECTIONS.ANNOUNCEMENTS, id);
  await updateDoc(docRef, { ...data, updatedAt: serverTimestamp() });
}

// ─── Alerts ───────────────────────────────────────────────────────────────────

export async function getActiveAlerts(): Promise<Alert[]> {
  const q = query(
    collection(db, COLLECTIONS.ALERTS),
    where("active", "==", true),
    orderBy("createdAt", "desc")
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as Alert);
}

export async function createAlert(
  data: Omit<Alert, "id" | "createdAt" | "updatedAt">
): Promise<string> {
  const docRef = await addDoc(collection(db, COLLECTIONS.ALERTS), {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function deactivateAlert(id: string): Promise<void> {
  const docRef = doc(db, COLLECTIONS.ALERTS, id);
  await updateDoc(docRef, { active: false, updatedAt: serverTimestamp() });
}

// ─── Events ───────────────────────────────────────────────────────────────────

export async function getEvents(params: {
  limit?: number;
  upcoming?: boolean;
  category?: string;
  startAfterDoc?: DocumentSnapshot;
}): Promise<{ items: Event[]; lastDoc: QueryDocumentSnapshot | null }> {
  const constraints: Parameters<typeof query>[1][] = [
    where("status", "==", "approved"),
    orderBy("startDate", "asc"),
    limit(params.limit || 20),
  ];

  if (params.upcoming) {
    constraints.unshift(where("startDate", ">=", Timestamp.fromDate(new Date())));
  }
  if (params.category) {
    constraints.push(where("category", "==", params.category));
  }
  if (params.startAfterDoc) {
    constraints.push(startAfter(params.startAfterDoc));
  }

  const q = query(collection(db, COLLECTIONS.EVENTS), ...constraints);
  const snapshot = await getDocs(q);
  const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as Event);
  const lastDoc =
    snapshot.docs.length > 0 ? snapshot.docs[snapshot.docs.length - 1] : null;
  return { items, lastDoc };
}

export async function createEvent(
  data: Omit<Event, "id" | "createdAt" | "updatedAt" | "attendeeIds">
): Promise<string> {
  const docRef = await addDoc(collection(db, COLLECTIONS.EVENTS), {
    ...data,
    attendeeIds: [],
    status: "approved",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function rsvpEvent(eventId: string, userId: string, attending: boolean): Promise<void> {
  const docRef = doc(db, COLLECTIONS.EVENTS, eventId);
  await updateDoc(docRef, {
    attendeeIds: attending ? arrayUnion(userId) : arrayRemove(userId),
    updatedAt: serverTimestamp(),
  });
}

// ─── Marketplace ──────────────────────────────────────────────────────────────

export async function getListings(params: {
  limit?: number;
  category?: string;
  startAfterDoc?: DocumentSnapshot;
}): Promise<{ items: MarketplaceListing[]; lastDoc: QueryDocumentSnapshot | null }> {
  const constraints: Parameters<typeof query>[1][] = [
    where("status", "==", "approved"),
    where("sold", "==", false),
    orderBy("createdAt", "desc"),
    limit(params.limit || 20),
  ];

  if (params.category) {
    constraints.unshift(where("category", "==", params.category));
  }
  if (params.startAfterDoc) {
    constraints.push(startAfter(params.startAfterDoc));
  }

  const q = query(collection(db, COLLECTIONS.MARKETPLACE), ...constraints);
  const snapshot = await getDocs(q);
  const items = snapshot.docs.map(
    (d) => ({ id: d.id, ...d.data() }) as MarketplaceListing
  );
  const lastDoc =
    snapshot.docs.length > 0 ? snapshot.docs[snapshot.docs.length - 1] : null;
  return { items, lastDoc };
}

export async function createListing(
  data: Omit<MarketplaceListing, "id" | "createdAt" | "updatedAt" | "viewCount" | "savedBy">
): Promise<string> {
  const docRef = await addDoc(collection(db, COLLECTIONS.MARKETPLACE), {
    ...data,
    viewCount: 0,
    savedBy: [],
    sold: false,
    status: "pending",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function updateListing(
  id: string,
  data: Partial<MarketplaceListing>
): Promise<void> {
  const docRef = doc(db, COLLECTIONS.MARKETPLACE, id);
  await updateDoc(docRef, { ...data, updatedAt: serverTimestamp() });
}

// ─── Projects ─────────────────────────────────────────────────────────────────

export async function getProjects(params: {
  limit?: number;
  status?: string;
  startAfterDoc?: DocumentSnapshot;
}): Promise<{ items: CommunityProject[]; lastDoc: QueryDocumentSnapshot | null }> {
  const constraints: Parameters<typeof query>[1][] = [
    orderBy("createdAt", "desc"),
    limit(params.limit || 20),
  ];

  if (params.status) {
    constraints.unshift(where("status", "==", params.status));
  }
  if (params.startAfterDoc) {
    constraints.push(startAfter(params.startAfterDoc));
  }

  const q = query(collection(db, COLLECTIONS.PROJECTS), ...constraints);
  const snapshot = await getDocs(q);
  const items = snapshot.docs.map(
    (d) => ({ id: d.id, ...d.data() }) as CommunityProject
  );
  const lastDoc =
    snapshot.docs.length > 0 ? snapshot.docs[snapshot.docs.length - 1] : null;
  return { items, lastDoc };
}

export async function createProject(
  data: Omit<CommunityProject, "id" | "createdAt" | "updatedAt" | "raisedAmount" | "volunteerSpotsFilled" | "volunteerIds" | "donorIds" | "updates">
): Promise<string> {
  const docRef = await addDoc(collection(db, COLLECTIONS.PROJECTS), {
    ...data,
    raisedAmount: 0,
    volunteerSpotsFilled: 0,
    volunteerIds: [],
    donorIds: [],
    updates: [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function volunteerForProject(
  projectId: string,
  userId: string,
  joining: boolean
): Promise<void> {
  const docRef = doc(db, COLLECTIONS.PROJECTS, projectId);
  await updateDoc(docRef, {
    volunteerIds: joining ? arrayUnion(userId) : arrayRemove(userId),
    volunteerSpotsFilled: increment(joining ? 1 : -1),
    updatedAt: serverTimestamp(),
  });
}

// ─── Forum ────────────────────────────────────────────────────────────────────

export async function getForumPosts(params: {
  limit?: number;
  category?: string;
  startAfterDoc?: DocumentSnapshot;
}): Promise<{ items: ForumPost[]; lastDoc: QueryDocumentSnapshot | null }> {
  const constraints: Parameters<typeof query>[1][] = [
    where("status", "==", "approved"),
    orderBy("pinned", "desc"),
    orderBy("createdAt", "desc"),
    limit(params.limit || 20),
  ];

  if (params.category) {
    constraints.unshift(where("category", "==", params.category));
  }
  if (params.startAfterDoc) {
    constraints.push(startAfter(params.startAfterDoc));
  }

  const q = query(collection(db, COLLECTIONS.FORUM_POSTS), ...constraints);
  const snapshot = await getDocs(q);
  const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as ForumPost);
  const lastDoc =
    snapshot.docs.length > 0 ? snapshot.docs[snapshot.docs.length - 1] : null;
  return { items, lastDoc };
}

export async function createForumPost(
  data: Omit<ForumPost, "id" | "createdAt" | "updatedAt" | "upvotes" | "downvotes" | "commentCount" | "viewCount">
): Promise<string> {
  const docRef = await addDoc(collection(db, COLLECTIONS.FORUM_POSTS), {
    ...data,
    upvotes: [],
    downvotes: [],
    commentCount: 0,
    viewCount: 0,
    pinned: false,
    locked: false,
    status: "approved",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function votePost(
  postId: string,
  userId: string,
  voteType: "up" | "down",
  remove = false
): Promise<void> {
  const docRef = doc(db, COLLECTIONS.FORUM_POSTS, postId);
  const field = voteType === "up" ? "upvotes" : "downvotes";
  await updateDoc(docRef, {
    [field]: remove ? arrayRemove(userId) : arrayUnion(userId),
  });
}

// ─── Comments ─────────────────────────────────────────────────────────────────

export async function getComments(
  postId: string,
  postType: string
): Promise<Comment[]> {
  const q = query(
    collection(db, COLLECTIONS.COMMENTS),
    where("postId", "==", postId),
    where("postType", "==", postType),
    where("status", "==", "approved"),
    orderBy("createdAt", "asc")
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as Comment);
}

export async function createComment(
  data: Omit<Comment, "id" | "createdAt" | "updatedAt" | "upvotes" | "downvotes">
): Promise<string> {
  const batch = writeBatch(db);

  const commentRef = doc(collection(db, COLLECTIONS.COMMENTS));
  batch.set(commentRef, {
    ...data,
    upvotes: [],
    downvotes: [],
    status: "approved",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  if (data.postType === "forum") {
    const postRef = doc(db, COLLECTIONS.FORUM_POSTS, data.postId);
    batch.update(postRef, { commentCount: increment(1), updatedAt: serverTimestamp() });
  }

  await batch.commit();
  return commentRef.id;
}

// ─── Reports ──────────────────────────────────────────────────────────────────

export async function createReport(
  data: Omit<Report, "id" | "createdAt" | "updatedAt">
): Promise<string> {
  const docRef = await addDoc(collection(db, COLLECTIONS.REPORTS), {
    ...data,
    status: "pending",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // Increment reporter count on target user if applicable
  if (data.targetType === "user") {
    const userRef = doc(db, COLLECTIONS.USERS, data.targetId);
    await updateDoc(userRef, { reportCount: increment(1) });
  }

  return docRef.id;
}

export async function getReports(params: {
  limit?: number;
  status?: string;
  startAfterDoc?: DocumentSnapshot;
}): Promise<{ items: Report[]; lastDoc: QueryDocumentSnapshot | null }> {
  const constraints: Parameters<typeof query>[1][] = [
    orderBy("createdAt", "desc"),
    limit(params.limit || 20),
  ];

  if (params.status) {
    constraints.unshift(where("status", "==", params.status));
  }
  if (params.startAfterDoc) {
    constraints.push(startAfter(params.startAfterDoc));
  }

  const q = query(collection(db, COLLECTIONS.REPORTS), ...constraints);
  const snapshot = await getDocs(q);
  const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as Report);
  const lastDoc =
    snapshot.docs.length > 0 ? snapshot.docs[snapshot.docs.length - 1] : null;
  return { items, lastDoc };
}

export async function resolveReport(
  reportId: string,
  resolvedBy: string,
  resolution: string,
  status: "resolved" | "dismissed"
): Promise<void> {
  const docRef = doc(db, COLLECTIONS.REPORTS, reportId);
  await updateDoc(docRef, {
    status,
    resolvedBy,
    resolution,
    updatedAt: serverTimestamp(),
  });
}

// ─── Feed (Combined) ──────────────────────────────────────────────────────────

export async function getHomeFeed(limitCount = 20) {
  const [announcements, alerts, events, forumPosts] = await Promise.all([
    getAnnouncements({ limit: 5 }),
    getActiveAlerts(),
    getEvents({ limit: 5, upcoming: true }),
    getForumPosts({ limit: 10 }),
  ]);

  return {
    announcements: announcements.items,
    alerts,
    events: events.items,
    forumPosts: forumPosts.items,
  };
}
