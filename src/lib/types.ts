export type Platform = 'ios' | 'macos' | 'windows' | 'android' | 'web' | 'cli' | 'lib';
export type ProjectStatus = 'live' | 'beta' | 'plan' | 'draft' | 'archived';
export type ProjectLayout = 'wide' | 'half' | 'compact';
export type ReleaseChannel = 'stable' | 'beta' | 'nightly';
export type ReleaseStatus = 'live' | 'draft' | 'plan';
export type ReviewDeviceType = 'phone' | 'desktop' | 'tablet';

export interface SiteSettings {
  site_name: string;
  hero_badge: string;
  hero_title: string;
  hero_subtitle: string;
  github_url: string;
  footer_text: string;
  r2_public_domain: string;
}

export interface Release {
  id: number;
  project_id: number;
  version: string;
  channel: ReleaseChannel;
  status: ReleaseStatus;
  is_latest: number;
  r2_key: string;
  file_name: string;
  file_size_bytes: number;
  sha256: string;
  changelog_md: string;
  download_count: number;
  released_at: string;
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
  projects: Project[];
  heroProjects: Project[];
  metrics: {
    totalProjects: number;
    liveProjects: number;
    totalDownloads: number;
    liveReleases: number;
  };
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
    r2ObjectCount: number;
    r2TotalBytes: number;
    r2QuotaBytes: number;
  };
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
  objects: {
    key: string;
    size: number;
    uploaded: string;
    etag: string;
    isOrphan: boolean;
    prefix: string;
  }[];
}
