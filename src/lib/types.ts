import { Timestamp } from "firebase/firestore";

export type UserRole = "resident" | "moderator" | "admin";

export type PostStatus = "pending" | "approved" | "rejected" | "flagged";

export type AlertSeverity = "info" | "warning" | "emergency";

export type MarketplaceCategory =
  | "for_sale"
  | "wanted"
  | "free"
  | "services"
  | "housing"
  | "lost_found";

export type ProjectStatus = "open" | "in_progress" | "completed" | "cancelled";

export type ForumCategory =
  | "general"
  | "questions"
  | "recommendations"
  | "complaints"
  | "suggestions"
  | "news";

export type EventCategory =
  | "community"
  | "meeting"
  | "social"
  | "sports"
  | "kids"
  | "education"
  | "other";

export interface User {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: UserRole;
  neighborhood?: string;
  address?: string;
  phone?: string;
  bio?: string;
  verified: boolean;
  banned: boolean;
  banReason?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  postCount: number;
  reportCount: number;
  notificationPreferences: NotificationPreferences;
}

export interface NotificationPreferences {
  emailAlerts: boolean;
  emailAnnouncements: boolean;
  emailEvents: boolean;
  emailMarketplace: boolean;
  pushEnabled: boolean;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  status: PostStatus;
  pinned: boolean;
  tags: string[];
  attachments: string[];
  viewCount: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  expiresAt?: Timestamp;
}

export interface Alert {
  id: string;
  title: string;
  content: string;
  severity: AlertSeverity;
  authorId: string;
  authorName: string;
  active: boolean;
  affectedAreas?: string[];
  contactInfo?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  expiresAt?: Timestamp;
}

export interface Event {
  id: string;
  title: string;
  description: string;
  category: EventCategory;
  location: string;
  locationUrl?: string;
  startDate: Timestamp;
  endDate: Timestamp;
  authorId: string;
  authorName: string;
  status: PostStatus;
  maxAttendees?: number;
  attendeeIds: string[];
  imageUrl?: string;
  cost?: number;
  isFree: boolean;
  tags: string[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface MarketplaceListing {
  id: string;
  title: string;
  description: string;
  category: MarketplaceCategory;
  price?: number;
  isFree: boolean;
  condition?: "new" | "like_new" | "good" | "fair" | "poor";
  imageUrls: string[];
  authorId: string;
  authorName: string;
  authorPhone?: string;
  status: PostStatus;
  sold: boolean;
  neighborhood?: string;
  tags: string[];
  viewCount: number;
  savedBy: string[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
  expiresAt?: Timestamp;
}

export interface CommunityProject {
  id: string;
  title: string;
  description: string;
  status: ProjectStatus;
  category: string;
  authorId: string;
  authorName: string;
  goalAmount?: number;
  raisedAmount: number;
  volunteerSpotsTotal?: number;
  volunteerSpotsFilled: number;
  volunteerIds: string[];
  donorIds: string[];
  imageUrl?: string;
  tags: string[];
  updates: ProjectUpdate[];
  status_notes?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  targetDate?: Timestamp;
}

export interface ProjectUpdate {
  id: string;
  content: string;
  authorId: string;
  authorName: string;
  createdAt: Timestamp;
}

export interface ForumPost {
  id: string;
  title: string;
  content: string;
  category: ForumCategory;
  authorId: string;
  authorName: string;
  authorPhotoURL?: string;
  status: PostStatus;
  pinned: boolean;
  locked: boolean;
  tags: string[];
  upvotes: string[];
  downvotes: string[];
  commentCount: number;
  viewCount: number;
  imageUrls: string[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Comment {
  id: string;
  postId: string;
  postType: "forum" | "announcement" | "event" | "project";
  content: string;
  authorId: string;
  authorName: string;
  authorPhotoURL?: string;
  parentId?: string;
  upvotes: string[];
  downvotes: string[];
  status: PostStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Report {
  id: string;
  reporterId: string;
  reporterName: string;
  targetId: string;
  targetType:
    | "user"
    | "announcement"
    | "forum_post"
    | "comment"
    | "listing"
    | "event"
    | "project";
  reason: string;
  details?: string;
  status: "pending" | "reviewed" | "resolved" | "dismissed";
  resolvedBy?: string;
  resolution?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface FeedItem {
  id: string;
  type: "announcement" | "alert" | "event" | "forum_post" | "project" | "listing";
  title: string;
  excerpt: string;
  authorName: string;
  authorRole?: UserRole;
  createdAt: Timestamp;
  priority: number;
  imageUrl?: string;
  data: Announcement | Alert | Event | ForumPost | CommunityProject | MarketplaceListing;
}

export interface PaginationParams {
  limit: number;
  startAfter?: unknown;
}

export interface FilterParams {
  category?: string;
  status?: string;
  authorId?: string;
  search?: string;
  sortBy?: "createdAt" | "updatedAt" | "viewCount" | "upvotes";
  sortOrder?: "asc" | "desc";
}
