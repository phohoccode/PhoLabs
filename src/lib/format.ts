import type { CategoryItem, Platform, PlatformItem, ProjectStatus, Release, ReleaseStatus } from './types';

export function hasDownloadSource(rel?: Pick<Release, 'r2_key' | 'external_url'> | null): boolean {
  if (!rel) return false;
  return Boolean(rel.r2_key?.trim() || rel.external_url?.trim());
}

export function isLiveDownloadable(
  rel?: Pick<Release, 'status' | 'r2_key' | 'external_url'> | null
): boolean {
  return Boolean(rel && rel.status === 'live' && hasDownloadSource(rel));
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let idx = 0;
  let val = bytes;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx += 1;
  }
  return `${val >= 10 || idx === 0 ? val.toFixed(0) : val.toFixed(1)} ${units[idx]}`;
}

export function formatDate(iso: string): string {
  if (!iso) return '—';
  const normalized = iso.includes('T') ? iso : iso.replace(' ', 'T') + 'Z';
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function platformLabel(
  platform: Platform | string,
  platforms?: Pick<PlatformItem, 'slug' | 'short_label' | 'name'>[]
): string {
  if (platforms?.length) {
    const found = platforms.find((p) => p.slug === platform);
    if (found) return found.short_label || found.name;
  }
  const map: Record<string, string> = {
    ios: 'iOS',
    macos: 'macOS',
    windows: 'Windows',
    android: 'Android',
    web: 'Web',
    cli: 'CLI',
    lib: 'Thư viện',
  };
  return map[platform] ?? platform;
}

export function categoryLabel(
  categorySlug: string,
  categories?: Pick<CategoryItem, 'slug' | 'name'>[]
): string {
  if (categories?.length) {
    const found = categories.find((c) => c.slug === categorySlug);
    if (found) return found.name;
  }
  const map: Record<string, string> = {
    utilities: 'Tiện ích',
    'photo-video': 'Ảnh & Video',
    productivity: 'Năng suất',
    security: 'Bảo mật',
    developer: 'Lập trình',
    system: 'Hệ thống',
  };
  return map[categorySlug] ?? categorySlug;
}

export function projectStatusMeta(status: ProjectStatus | string): {
  label: string;
  bg: string;
  color: string;
} {
  switch (status) {
    case 'live':
      return { label: 'Miễn phí', bg: 'var(--ap-green-bg)', color: 'var(--ap-green)' };
    case 'beta':
      return { label: 'Thử nghiệm', bg: 'var(--ap-amber-bg)', color: 'var(--ap-amber)' };
    case 'plan':
      return { label: 'Sắp ra mắt', bg: 'var(--ap-amber-bg)', color: 'var(--ap-amber)' };
    case 'draft':
      return { label: 'Bản nháp', bg: 'var(--ap-card)', color: 'var(--ap-muted)' };
    case 'archived':
      return { label: 'Lưu trữ', bg: 'var(--ap-card)', color: 'var(--ap-muted)' };
    default:
      return { label: status, bg: 'var(--ap-card)', color: 'var(--ap-muted)' };
  }
}

export function releaseStatusMeta(status: ReleaseStatus | string): {
  label: string;
  bg: string;
  color: string;
} {
  switch (status) {
    case 'live':
      return { label: 'Sẵn sàng', bg: 'var(--ap-green-bg)', color: 'var(--ap-green)' };
    case 'plan':
      return { label: 'Sắp ra mắt', bg: 'var(--ap-amber-bg)', color: 'var(--ap-amber)' };
    case 'draft':
      return { label: 'Nháp', bg: 'var(--ap-card)', color: 'var(--ap-muted)' };
    default:
      return { label: status, bg: 'var(--ap-card)', color: 'var(--ap-muted)' };
  }
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}
