export interface SiteSettings {
  site_name: string;
  hero_badge: string;
  hero_title: string;
  hero_subtitle: string;
  github_url: string;
  footer_text: string;
  r2_public_domain: string;
  home_show_hero: string;
  home_show_categories: string;
  home_show_top_downloads: string;
  home_show_top_rated: string;
  sidebar_hide_empty_platforms: string;
}

export const DEFAULT_SETTINGS: SiteSettings = {
  site_name: 'PhoLabs',
  hero_badge: '100% Miễn phí • Mã nguồn mở • Không quảng cáo',
  hero_title: 'Ứng dụng miễn phí.\nTinh gọn cho thiết bị của bạn.',
  hero_subtitle:
    'Kho ứng dụng miễn phí, mã nguồn mở của PhoLabs — gọn nhẹ, không quảng cáo và tôn trọng quyền riêng tư tuyệt đối.',
  github_url: 'https://github.com/phohoccode',
  footer_text: '© 2027 PhoLabs. Phần mềm miễn phí & mã nguồn mở theo giấy phép MIT.',
  r2_public_domain: '',
  home_show_hero: '1',
  home_show_categories: '1',
  home_show_top_downloads: '1',
  home_show_top_rated: '1',
  sidebar_hide_empty_platforms: '0',
};

export interface PlatformRow {
  id: number;
  slug: string;
  name: string;
  short_label: string;
  icon: string;
  sort_order: number;
  is_visible: number;
  created_at: string;
  updated_at: string;
}

export interface CategoryRow {
  id: number;
  slug: string;
  name: string;
  description: string;
  icon: string;
  sort_order: number;
  is_visible: number;
  show_on_home: number;
  created_at: string;
  updated_at: string;
}

export const DEFAULT_PLATFORMS: PlatformRow[] = [
  { id: 1, slug: 'ios', name: 'iPhone / iOS', short_label: 'iOS', icon: 'smartphone', sort_order: 1, is_visible: 1, created_at: '', updated_at: '' },
  { id: 2, slug: 'macos', name: 'macOS', short_label: 'macOS', icon: 'laptop', sort_order: 2, is_visible: 1, created_at: '', updated_at: '' },
  { id: 3, slug: 'windows', name: 'Windows', short_label: 'Windows', icon: 'monitor', sort_order: 3, is_visible: 1, created_at: '', updated_at: '' },
  { id: 4, slug: 'android', name: 'Android', short_label: 'Android', icon: 'smartphone', sort_order: 4, is_visible: 1, created_at: '', updated_at: '' },
  { id: 5, slug: 'web', name: 'Web', short_label: 'Web', icon: 'globe', sort_order: 5, is_visible: 1, created_at: '', updated_at: '' },
  { id: 6, slug: 'cli', name: 'CLI', short_label: 'CLI', icon: 'terminal', sort_order: 6, is_visible: 1, created_at: '', updated_at: '' },
  { id: 7, slug: 'lib', name: 'Thư viện', short_label: 'Thư viện', icon: 'package', sort_order: 7, is_visible: 1, created_at: '', updated_at: '' },
];

export const DEFAULT_CATEGORIES: CategoryRow[] = [
  { id: 1, slug: 'utilities', name: 'Tiện ích', description: 'Công cụ gọn nhẹ hỗ trợ tác vụ hằng ngày trên thiết bị.', icon: 'wrench', sort_order: 1, is_visible: 1, show_on_home: 1, created_at: '', updated_at: '' },
  { id: 2, slug: 'photo-video', name: 'Ảnh & Video', description: 'Quản lý, dọn dẹp và xử lý hình ảnh, video nhanh chóng.', icon: 'image', sort_order: 2, is_visible: 1, show_on_home: 1, created_at: '', updated_at: '' },
  { id: 3, slug: 'productivity', name: 'Năng suất', description: 'Tăng tốc công việc, ghi chú và quản lý clipboard thông minh.', icon: 'zap', sort_order: 3, is_visible: 1, show_on_home: 1, created_at: '', updated_at: '' },
  { id: 4, slug: 'security', name: 'Bảo mật & Quyền riêng tư', description: 'Bảo vệ tài liệu cá nhân, che thông tin nhạy cảm ngoại tuyến.', icon: 'shield', sort_order: 4, is_visible: 1, show_on_home: 1, created_at: '', updated_at: '' },
  { id: 5, slug: 'developer', name: 'Công cụ lập trình', description: 'Ứng dụng, CLI và thư viện mã nguồn mở cho nhà phát triển.', icon: 'code', sort_order: 5, is_visible: 1, show_on_home: 1, created_at: '', updated_at: '' },
  { id: 6, slug: 'system', name: 'Hệ thống & Tối ưu', description: 'Tinh chỉnh giao diện, tối ưu hiệu năng và dọn dẹp hệ thống.', icon: 'cpu', sort_order: 6, is_visible: 1, show_on_home: 1, created_at: '', updated_at: '' },
];

export interface ProjectRow {
  id: number;
  slug: string;
  name: string;
  tagline: string;
  description_md: string;
  platform: string;
  category_slug?: string;
  tags_json: string;
  status: string;
  layout: string;
  featured_in_hero: number;
  repo_url: string;
  license: string;
  icon_key: string;
  cover_key: string;
  screenshots_json?: string;
  accent_gradient: string;
  sort_order: number;
  is_visible: number;
  created_at: string;
  updated_at: string;
}

export interface ReleaseRow {
  id: number;
  project_id: number;
  version: string;
  channel: string;
  status: string;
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

export interface ReleaseWithProjectRow extends ReleaseRow {
  project_name: string;
  project_slug: string;
  project_platform: string;
}

export interface UserRow {
  id: number;
  google_sub: string;
  email: string;
  name: string;
  avatar_url: string;
  created_at: string;
  updated_at: string;
}

export interface ReviewWithUserRow {
  id: number;
  project_id: number;
  user_id: number;
  rating: number;
  device_type: string;
  comment: string;
  helpful_count: number;
  created_at: string;
  updated_at: string;
  user_name: string;
  user_avatar: string;
}

export interface RatingStatRow {
  project_id: number;
  avg_rating: number;
  review_count: number;
}

export function parseTags(tagsJson: string): string[] {
  try {
    const parsed = JSON.parse(tagsJson);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

export function parseScreenshots(screenshotsJson?: string): string[] {
  if (!screenshotsJson) return [];
  try {
    const parsed = JSON.parse(screenshotsJson);
    return Array.isArray(parsed)
      ? parsed.filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
      : [];
  } catch {
    return [];
  }
}

export function serializeProject(row: ProjectRow) {
  const screenshotKeys = parseScreenshots(row.screenshots_json);
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    tagline: row.tagline,
    description_md: row.description_md,
    platform: row.platform,
    category_slug: row.category_slug || 'utilities',
    tags: parseTags(row.tags_json),
    status: row.status,
    layout: row.layout,
    featured_in_hero: row.featured_in_hero === 1,
    repo_url: row.repo_url,
    license: row.license,
    icon_key: row.icon_key,
    icon_url: row.icon_key ? `/api/media/${row.icon_key}` : '',
    cover_key: row.cover_key,
    cover_url: row.cover_key ? `/api/media/${row.cover_key}` : '',
    screenshot_keys: screenshotKeys,
    screenshot_urls: screenshotKeys.map((k) => `/api/media/${k}`),
    accent_gradient: row.accent_gradient,
    sort_order: row.sort_order,
    is_visible: row.is_visible === 1,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function serializePlatform(row: PlatformRow) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    short_label: row.short_label || row.name,
    icon: row.icon || 'smartphone',
    sort_order: row.sort_order,
    is_visible: row.is_visible === 1,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function serializeCategory(row: CategoryRow) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description || '',
    icon: row.icon || 'grid',
    sort_order: row.sort_order,
    is_visible: row.is_visible === 1,
    show_on_home: row.show_on_home === 1,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function getPlatforms(
  db: D1Database,
  options?: { onlyVisible?: boolean }
) {
  try {
    const sql = options?.onlyVisible
      ? 'SELECT * FROM platforms WHERE is_visible = 1 ORDER BY sort_order ASC, id ASC'
      : 'SELECT * FROM platforms ORDER BY sort_order ASC, id ASC';
    const res = await db.prepare(sql).all<PlatformRow>();
    return res.results.map(serializePlatform);
  } catch {
    return DEFAULT_PLATFORMS.map(serializePlatform);
  }
}

export async function getCategories(
  db: D1Database,
  options?: { onlyVisible?: boolean }
) {
  try {
    const sql = options?.onlyVisible
      ? 'SELECT * FROM categories WHERE is_visible = 1 ORDER BY sort_order ASC, id ASC'
      : 'SELECT * FROM categories ORDER BY sort_order ASC, id ASC';
    const res = await db.prepare(sql).all<CategoryRow>();
    return res.results.map(serializeCategory);
  } catch {
    return DEFAULT_CATEGORIES.map(serializeCategory);
  }
}

export async function getSiteSettings(db: D1Database): Promise<SiteSettings> {
  const { results } = await db.prepare('SELECT key, value FROM site_settings').all<{ key: string; value: string }>();
  const merged: SiteSettings = { ...DEFAULT_SETTINGS };
  for (const row of results) {
    if (row.key in merged) {
      merged[row.key as keyof SiteSettings] = row.value;
    }
  }
  return merged;
}

export async function getProjectRatingStatsMap(db: D1Database): Promise<Map<number, RatingStatRow>> {
  const map = new Map<number, RatingStatRow>();
  try {
    const res = await db
      .prepare(
        `SELECT project_id, ROUND(AVG(rating), 1) AS avg_rating, COUNT(*) AS review_count
         FROM reviews
         GROUP BY project_id`
      )
      .all<RatingStatRow>();
    for (const row of res.results) {
      map.set(row.project_id, row);
    }
  } catch {
    // Gracefully return empty map if migration 0004 has not been applied yet
  }
  return map;
}

export async function sha256Hex(buffer: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  const bytes = new Uint8Array(digest);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
