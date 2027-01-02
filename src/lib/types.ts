export type Platform = string;
export type ProjectStatus = 'live' | 'beta' | 'plan' | 'draft' | 'archived';
export type ProjectLayout = 'wide' | 'half' | 'compact';
export type ReleaseChannel = 'stable' | 'beta' | 'nightly';
export type ReleaseStatus = 'live' | 'draft' | 'plan';
export type ReviewDeviceType = 'phone' | 'desktop' | 'tablet';
export type FeedbackCategory = 'bug' | 'suggestion' | 'other';
export type FeedbackStatus = 'new' | 'reviewed' | 'resolved';

export interface PlatformItem {
  id: number;
  slug: string;
  name: string;
  short_label: string;
  icon: string;
  sort_order: number;
  is_visible: boolean;
  project_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface CategoryItem {
  id: number;
  slug: string;
  name: string;
  description: string;
  icon: string;
  sort_order: number;
  is_visible: boolean;
  show_on_home: boolean;
  project_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface TaxonomyPayload {
  platforms: PlatformItem[];
  categories: CategoryItem[];
}

export interface SiteSettings {
  site_name: string;
  hero_badge: string;
  hero_title: string;
  hero_subtitle: string;
  github_url: string;
  footer_text: string;
  r2_public_domain: string;
  home_show_hero?: string;
  home_show_categories?: string;
  home_show_top_downloads?: string;
  home_show_top_rated?: string;
  sidebar_hide_empty_platforms?: string;
}

export interface Release {
  id: number;
  project_id: number;
  version: string;
  channel: ReleaseChannel;
  status: ReleaseStatus;
  is_latest: number;
  r2_key: string;
  external_url?: string;
  file_name: string;
  file_size_bytes: number;
  sha256: string;
  changelog_md: string;
  download_count: number;
  released_at: string;
}

export interface GithubReleaseAsset {
  name: string;
  size: number;
  download_url: string;
}

export interface GithubLatestRelease {
  tag_name: string;
  version: string;
  name: string;
  body: string;
  html_url: string;
  published_at: string;
  prerelease: boolean;
  assets: GithubReleaseAsset[];
}

export interface ReleaseWithProject extends Release {
  project_name: string;
  project_slug: string;
  project_platform: Platform;
}

export interface Project {
  id: number;
  slug: string;
  name: string;
  tagline: string;
  description_md: string;
  platform: Platform;
  category_slug: string;
  tags: string[];
  status: ProjectStatus;
  layout: ProjectLayout;
  featured_in_hero: boolean;
  repo_url: string;
  license: string;
  icon_key: string;
  icon_url: string;
  cover_key: string;
  cover_url: string;
  screenshot_keys: string[];
  screenshot_urls: string[];
  accent_gradient: string;
  sort_order: number;
  is_visible: boolean;
  created_at: string;
  updated_at: string;
  latest_release?: Release | null;
  release_count?: number;
  total_downloads?: number;
  avg_rating?: number;
  review_count?: number;
}

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  avatar_url: string;
}

export interface ReviewItem {
  id: number;
  project_id: number;
  user_id: number;
  user_name: string;
  user_avatar: string;
  rating: number;
  device_type: ReviewDeviceType;
  comment: string;
  helpful_count: number;
  user_vote: 'yes' | 'no' | null;
  is_owner: boolean;
  created_at: string;
  updated_at: string;
}

export interface ReviewSummary {
  average: number;
  total: number;
  distribution: {
    5: number;
    4: number;
    3: number;
    2: number;
    1: number;
  };
}

export interface ReviewsPayload {
  summary: ReviewSummary;
  reviews: ReviewItem[];
  myReview: ReviewItem | null;
}

export interface SitePayload {
  settings: SiteSettings;
  platforms?: PlatformItem[];
  categories?: CategoryItem[];
  projects: Project[];
  heroProjects: Project[];
  metrics: {
    totalProjects: number;
    liveProjects: number;
    totalDownloads: number;
    liveReleases: number;
  };
}

export interface AdminAppAnalytics {
  id: number;
  slug: string;
  name: string;
  platform: Platform;
  status: ProjectStatus;
  icon_url: string;
  accent_gradient: string;
  latest_version: string;
  release_count: number;
  total_downloads: number;
  review_count: number;
  avg_rating: number;
}

export interface AdminUserItem {
  id: number;
  name: string;
  email: string;
  avatar_url: string;
  created_at: string;
  updated_at: string;
  review_count: number;
  avg_rating: number;
}

export interface AdminReviewItem {
  id: number;
  project_id: number;
  project_name: string;
  project_slug: string;
  project_icon_url: string;
  user_id: number;
  user_name: string;
  user_email: string;
  user_avatar: string;
  rating: number;
  device_type: ReviewDeviceType;
  comment: string;
  helpful_count: number;
  created_at: string;
  updated_at: string;
}

export interface AdminReviewsPayload {
  summary: ReviewSummary;
  reviews: AdminReviewItem[];
  projects: { id: number; name: string; slug: string }[];
}

export interface AdminFeedbackItem {
  id: number;
  project_id: number;
  project_name: string;
  project_slug: string;
  user_id: number | null;
  category: FeedbackCategory;
  sender_name: string;
  sender_email: string;
  message: string;
  status: FeedbackStatus;
  admin_note: string;
  created_at: string;
  updated_at: string;
}

export interface AdminFeedbackPayload {
  counts: {
    total: number;
    new: number;
    reviewed: number;
    resolved: number;
  };
  items: AdminFeedbackItem[];
  projects: { id: number; name: string; slug: string }[];
}

export interface AdminOverview {
  adminUser: string;
  bucketName: string;
  siteName: string;
  stats: {
    totalProjects: number;
    liveProjects: number;
    totalReleases: number;
    liveReleases: number;
    totalDownloads: number;
    totalUsers: number;
    totalReviews: number;
    avgRating: number;
    newFeedbackCount: number;
    totalFeedbackCount: number;
    r2ObjectCount: number;
    r2TotalBytes: number;
    r2QuotaBytes: number;
  };
  appsAnalytics: AdminAppAnalytics[];
  recentReviews: AdminReviewItem[];
}

export interface R2UsageRef {
  projectName: string;
  projectSlug: string;
  role: 'icon' | 'cover' | 'screenshot' | 'release';
  detail?: string;
}

export interface R2ExplorerObject {
  key: string;
  size: number;
  uploaded: string;
  etag: string;
  isOrphan: boolean;
  prefix: string;
  isImage: boolean;
  previewUrl: string | null;
  usedBy: R2UsageRef[];
}

export interface R2ExplorerPayload {
  totalObjects: number;
  totalBytes: number;
  orphanCount: number;
  orphanBytes: number;
  folders: {
    prefix: string;
    count: number;
    totalBytes: number;
    orphanCount: number;
  }[];
  objects: R2ExplorerObject[];
}
