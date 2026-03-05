export const APP_NAME = "Community Portal Hub";
export const APP_DESCRIPTION = "Your neighborhood's digital home";

export const COLLECTIONS = {
  USERS: "users",
  ANNOUNCEMENTS: "announcements",
  ALERTS: "alerts",
  EVENTS: "events",
  MARKETPLACE: "marketplace",
  PROJECTS: "projects",
  FORUM_POSTS: "forum_posts",
  COMMENTS: "comments",
  REPORTS: "reports",
  NOTIFICATIONS: "notifications",
  RATE_LIMITS: "rate_limits",
} as const;

export const RATE_LIMITS = {
  POSTS_PER_HOUR: 5,
  POSTS_PER_DAY: 20,
  COMMENTS_PER_HOUR: 20,
  REPORTS_PER_DAY: 10,
  LISTINGS_PER_DAY: 10,
} as const;

export const PAGINATION = {
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 50,
} as const;

export const MARKETPLACE_CATEGORIES = [
  { value: "for_sale", label: "For Sale" },
  { value: "wanted", label: "Wanted" },
  { value: "free", label: "Free" },
  { value: "services", label: "Services" },
  { value: "housing", label: "Housing" },
  { value: "lost_found", label: "Lost & Found" },
] as const;

export const FORUM_CATEGORIES = [
  { value: "general", label: "General" },
  { value: "questions", label: "Questions" },
  { value: "recommendations", label: "Recommendations" },
  { value: "complaints", label: "Complaints" },
  { value: "suggestions", label: "Suggestions" },
  { value: "news", label: "Local News" },
] as const;

export const EVENT_CATEGORIES = [
  { value: "community", label: "Community" },
  { value: "meeting", label: "Meeting" },
  { value: "social", label: "Social" },
  { value: "sports", label: "Sports & Recreation" },
  { value: "kids", label: "Kids & Family" },
  { value: "education", label: "Education" },
  { value: "other", label: "Other" },
] as const;

export const ALERT_SEVERITY_CONFIG = {
  info: {
    label: "Info",
    color: "bg-blue-50 border-blue-200 text-blue-800",
    iconColor: "text-blue-500",
    badgeColor: "bg-blue-100 text-blue-800",
  },
  warning: {
    label: "Warning",
    color: "bg-yellow-50 border-yellow-200 text-yellow-800",
    iconColor: "text-yellow-500",
    badgeColor: "bg-yellow-100 text-yellow-800",
  },
  emergency: {
    label: "Emergency",
    color: "bg-red-50 border-red-200 text-red-800",
    iconColor: "text-red-500",
    badgeColor: "bg-red-100 text-red-800",
  },
} as const;

export const REPORT_REASONS = [
  "Spam",
  "Harassment or bullying",
  "Hate speech",
  "False information",
  "Scam or fraud",
  "Inappropriate content",
  "Privacy violation",
  "Other",
] as const;

export const NEIGHBORHOODS = [
  "Downtown",
  "North End",
  "South Side",
  "East Village",
  "West Hills",
  "Riverside",
  "Lakewood",
  "Oak Park",
  "Maple Grove",
  "Cedar Heights",
] as const;

export const MAX_IMAGE_SIZE_MB = 5;
export const MAX_IMAGES_PER_POST = 8;
export const SUPPORTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
