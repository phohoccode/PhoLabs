export interface SiteSettings {
  site_name: string;
  hero_badge: string;
  hero_title: string;
  hero_subtitle: string;
  github_url: string;
  footer_text: string;
  r2_public_domain: string;
}

export const DEFAULT_SETTINGS: SiteSettings = {
  site_name: 'ipa.phodev.xyz',
  hero_badge: '100% Miễn phí • Mã nguồn mở • Không quảng cáo',
  hero_title: 'Ứng dụng miễn phí.\nTinh gọn cho thiết bị của bạn.',
  hero_subtitle:
    'Bộ sưu tập ứng dụng miễn phí, mã nguồn mở, tập trung vào tốc độ và quyền riêng tư tuyệt đối trên thiết bị của bạn.',
  github_url: 'https://github.com/phohoccode',
  footer_text: '© 2027 ipa.phodev.xyz. Phần mềm miễn phí & mã nguồn mở theo giấy phép MIT.',
  r2_public_domain: '',
};

export interface ProjectRow {
  id: number;
  slug: string;
  name: string;
  tagline: string;
  description_md: string;
  platform: string;
  tags_json: string;
  status: string;
  layout: string;
  featured_in_hero: number;
  repo_url: string;
  license: string;
  icon_key: string;
  cover_key: string;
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

export function parseTags(tagsJson: string): string[] {
  try {
    const parsed = JSON.parse(tagsJson);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

export function serializeProject(row: ProjectRow) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    tagline: row.tagline,
    description_md: row.description_md,
    platform: row.platform,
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
    accent_gradient: row.accent_gradient,
    sort_order: row.sort_order,
    is_visible: row.is_visible === 1,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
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

export async function sha256Hex(buffer: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  const bytes = new Uint8Array(digest);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
