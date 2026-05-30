export type ScraperStatus = "idle" | "running" | "paused" | "stopped" | "completed" | "error";

export type SearchSourceId =
  | "google"
  | "googleMaps"
  | "bing"
  | "duckduckgo"
  | "yahoo"
  | "brave"
  | "ecosia"
  | "linkedin"
  | "facebook"
  | "instagram";

export type BusinessLead = {
  id: string;
  name: string;
  contactName?: string;
  website?: string;
  phone?: string;
  email?: string;
  address?: string;
  instagram?: string;
  facebook?: string;
  linkedin?: string;
  googleMaps?: string;
  source: string;
  confidence: number;
  discoveredAt: string;
};

export type SearchQuery = {
  keyword: string;
  city: string;
  country: string;
  niche: string;
  maxResults: number;
  sources: SearchSourceId[];
  usePublicProxy: boolean;
  searchPage: number;
};

export type SocialInput = {
  instagram: string;
  facebook: string;
  tiktok: string;
  linkedin: string;
};

export type SocialProfile = {
  id: string;
  network: "Instagram" | "Facebook" | "TikTok" | "LinkedIn";
  url: string;
  profileName?: string;
  bio?: string;
  followers?: string;
  visibleEngagement?: string;
  publicComments?: string[];
  status: "pending" | "analyzed" | "blocked" | "error";
  notes?: string;
};

export type ScraperLog = {
  id: string;
  level: "info" | "success" | "warning" | "error";
  message: string;
  timestamp: string;
};

export type ScraperOptions = {
  onLead: (lead: BusinessLead) => void;
  onLog: (log: Omit<ScraperLog, "id" | "timestamp">) => void;
  onProgress: (value: number) => void;
  shouldPause: () => boolean;
  shouldStop: () => boolean;
};
