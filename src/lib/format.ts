import type { Platform, ProjectStatus, ReleaseStatus } from './types';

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

export function platformLabel(platform: Platform | string): string {
  const map: Record<string, string> = {
    ios: 'iOS',
    macos: 'macOS',
    windows: 'Windows',
    android: 'Android',
    web: 'Web',
    cli: 'CLI',
    lib: 'Library',
  };
  return map[platform] ?? platform;
}

export function projectStatusMeta(status: ProjectStatus | string): {
  label: string;
  bg: string;
  color: string;
} {
  switch (status) {
    case 'live':
      return { label: 'Miễn phí', bg: 'var(--status-live-bg)', color: 'var(--status-live-fg)' };
    case 'beta':
      return { label: 'Beta', bg: 'var(--status-plan-bg)', color: 'var(--status-plan-fg)' };
    case 'plan':
      return { label: 'Sắp ra mắt', bg: 'var(--status-plan-bg)', color: 'var(--status-plan-fg)' };
    case 'draft':
      return { label: 'Bản nháp', bg: 'var(--ui-muted)', color: 'var(--ui-muted-foreground)' };
    case 'archived':
      return { label: 'Lưu trữ', bg: 'var(--ui-muted)', color: 'var(--ui-muted-foreground)' };
    default:
      return { label: status, bg: 'var(--ui-muted)', color: 'var(--ui-muted-foreground)' };
  }
}

export function releaseStatusMeta(status: ReleaseStatus | string): {
  label: string;
  bg: string;
  color: string;
} {
  switch (status) {
    case 'live':
      return { label: 'Sẵn sàng', bg: 'var(--status-live-bg)', color: 'var(--status-live-fg)' };
    case 'plan':
      return { label: 'Sắp ra mắt', bg: 'var(--status-plan-bg)', color: 'var(--status-plan-fg)' };
    case 'draft':
      return { label: 'Nháp', bg: 'var(--ui-muted)', color: 'var(--ui-muted-foreground)' };
    default:
      return { label: status, bg: 'var(--ui-muted)', color: 'var(--ui-muted-foreground)' };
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

export async function computeFileSha256(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
