import { z } from 'zod';

export const PLATFORMS = ['ios', 'macos', 'windows', 'android', 'web', 'cli', 'lib'] as const;
export const PROJECT_STATUSES = ['live', 'beta', 'plan', 'draft', 'archived'] as const;
export const PROJECT_LAYOUTS = ['wide', 'half', 'compact'] as const;
export const RELEASE_CHANNELS = ['stable', 'beta', 'nightly'] as const;
export const RELEASE_STATUSES = ['live', 'draft', 'plan'] as const;
export const REVIEW_DEVICES = ['phone', 'desktop', 'tablet'] as const;
export const FEEDBACK_CATEGORIES = ['bug', 'suggestion', 'other'] as const;
export const FEEDBACK_STATUSES = ['new', 'reviewed', 'resolved'] as const;

export const ALLOWED_MEDIA_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/avif',
  'image/svg+xml',
  'image/gif',
]);

export const MAX_MEDIA_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_DIRECT_RELEASE_BYTES = 95 * 1024 * 1024; // 95 MB

export const loginSchema = z.object({
  username: z.string().trim().min(1, 'Vui lòng nhập tên đăng nhập').max(128),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu').max(256),
});

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, 'Đường dẫn không được để trống')
  .max(64, 'Đường dẫn tối đa 64 ký tự')
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Đường dẫn chỉ gồm chữ thường, số và dấu gạch ngang');

export const createProjectSchema = z.object({
  slug: slugSchema,
  name: z.string().trim().min(1, 'Tên dự án không được để trống').max(100),
  tagline: z.string().trim().min(1, 'Mô tả ngắn không được để trống').max(400),
  description_md: z.string().max(50000).optional().default(''),
  platform: slugSchema.default('ios'),
  category_slug: slugSchema.optional().default('utilities'),
  tags: z.array(z.string().trim().min(1).max(32)).max(12).optional().default([]),
  status: z.enum(PROJECT_STATUSES).default('live'),
  layout: z.enum(PROJECT_LAYOUTS).default('half'),
  featured_in_hero: z.boolean().optional().default(false),
  repo_url: z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === '' || /^https?:\/\//i.test(v), 'Liên kết kho mã nguồn phải bắt đầu bằng http:// hoặc https://')
    .optional()
    .default(''),
  license: z.string().trim().max(40).optional().default('MIT'),
  icon_key: z.string().trim().max(240).optional().default(''),
  cover_key: z.string().trim().max(240).optional().default(''),
  screenshot_keys: z.array(z.string().trim().min(1).max(240)).max(12).optional().default([]),
  accent_gradient: z.string().trim().max(200).optional().default(''),
  sort_order: z.number().int().min(0).max(100000).optional(),
  is_visible: z.boolean().optional().default(true),
});

export const updateProjectSchema = createProjectSchema.partial();

export const reorderProjectsSchema = z.object({
  orderedIds: z.array(z.number().int().positive()).min(1).max(500),
});

export const createPlatformSchema = z.object({
  slug: slugSchema,
  name: z.string().trim().min(1, 'Tên nền tảng không được để trống').max(60),
  short_label: z.string().trim().max(30).optional().default(''),
  icon: z.string().trim().min(1).max(40).optional().default('smartphone'),
  sort_order: z.number().int().min(0).max(100000).optional(),
  is_visible: z.boolean().optional().default(true),
});

export const updatePlatformSchema = createPlatformSchema.partial();

export const createCategorySchema = z.object({
  slug: slugSchema,
  name: z.string().trim().min(1, 'Tên thể loại không được để trống').max(60),
  description: z.string().trim().max(240).optional().default(''),
  icon: z.string().trim().min(1).max(40).optional().default('grid'),
  sort_order: z.number().int().min(0).max(100000).optional(),
  is_visible: z.boolean().optional().default(true),
  show_on_home: z.boolean().optional().default(true),
});

export const updateCategorySchema = createCategorySchema.partial();

export const createPlanReleaseSchema = z.object({
  project_id: z.number().int().positive(),
  version: z.string().trim().min(1).max(64),
  channel: z.enum(RELEASE_CHANNELS).default('stable'),
  status: z.enum(RELEASE_STATUSES).default('plan'),
  is_latest: z.boolean().default(false),
  external_url: z
    .string()
    .trim()
    .max(500)
    .refine(
      (v) => v === '' || /^https?:\/\//i.test(v),
      'Liên kết tải ngoài phải bắt đầu bằng http:// hoặc https://'
    )
    .optional()
    .default(''),
  file_name: z.string().trim().max(180).optional().default(''),
  file_size_bytes: z.number().int().min(0).max(20_000_000_000).optional().default(0),
  changelog_md: z.string().max(20000).optional().default(''),
  released_at: z.string().trim().max(64).optional(),
});

export const updateReleaseSchema = z.object({
  version: z.string().trim().min(1).max(64).optional(),
  channel: z.enum(RELEASE_CHANNELS).optional(),
  status: z.enum(RELEASE_STATUSES).optional(),
  is_latest: z.boolean().optional(),
  external_url: z
    .string()
    .trim()
    .max(500)
    .refine(
      (v) => v === '' || /^https?:\/\//i.test(v),
      'Liên kết tải ngoài phải bắt đầu bằng http:// hoặc https://'
    )
    .optional(),
  file_name: z.string().trim().max(180).optional(),
  file_size_bytes: z.number().int().min(0).max(20_000_000_000).optional(),
  changelog_md: z.string().max(20000).optional(),
  released_at: z.string().trim().max(64).optional(),
});

export const settingsSchema = z.object({
  site_name: z.string().trim().min(1).max(80),
  hero_badge: z.string().trim().max(140),
  hero_title: z.string().trim().min(1).max(200),
  hero_subtitle: z.string().trim().max(600),
  github_url: z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === '' || /^https?:\/\//i.test(v), 'Liên kết GitHub phải bắt đầu bằng http:// hoặc https://'),
  footer_text: z.string().trim().max(240),
  r2_public_domain: z
    .string()
    .trim()
    .max(200)
    .refine(
      (v) => v === '' || /^[a-z0-9.-]+$/i.test(v) || /^https?:\/\/[a-z0-9.-]+$/i.test(v),
      'Tên miền tải tệp không hợp lệ'
    ),
  home_show_hero: z.enum(['0', '1']).optional(),
  home_show_categories: z.enum(['0', '1']).optional(),
  home_show_top_downloads: z.enum(['0', '1']).optional(),
  home_show_top_rated: z.enum(['0', '1']).optional(),
  sidebar_hide_empty_platforms: z.enum(['0', '1']).optional(),
});

export const deleteR2ObjectsSchema = z.object({
  keys: z.array(z.string().min(1).max(300)).min(1).max(100),
});

export const createReviewSchema = z.object({
  rating: z.number().int().min(1, 'Vui lòng chọn từ 1 đến 5 sao').max(5),
  device_type: z.enum(REVIEW_DEVICES).default('phone'),
  comment: z.string().trim().max(2000, 'Đánh giá tối đa 2000 ký tự').optional().default(''),
});

export const voteReviewSchema = z.object({
  helpful: z.boolean(),
});

export const createFeedbackSchema = z.object({
  category: z.enum(FEEDBACK_CATEGORIES).default('suggestion'),
  sender_name: z.string().trim().max(80, 'Tên tối đa 80 ký tự').optional().default(''),
  sender_email: z
    .string()
    .trim()
    .max(160, 'Email tối đa 160 ký tự')
    .refine((v) => v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Địa chỉ email không hợp lệ')
    .optional()
    .default(''),
  message: z
    .string()
    .trim()
    .min(5, 'Vui lòng nhập nội dung ít nhất 5 ký tự')
    .max(2000, 'Nội dung tối đa 2000 ký tự'),
});

export const updateFeedbackSchema = z.object({
  status: z.enum(FEEDBACK_STATUSES).optional(),
  admin_note: z.string().trim().max(1000, 'Ghi chú tối đa 1000 ký tự').optional(),
});

export function isValidHttpUrl(url?: string | null): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isSafeR2Key(key: string): boolean {
  if (!key || key.length > 300) return false;
  if (key.startsWith('/') || key.endsWith('/')) return false;
  if (key.includes('..') || key.includes('\\') || key.includes('//')) return false;
  if (/[\x00-\x1f\x7f]/.test(key)) return false;
  return /^[a-zA-Z0-9._/-]+$/.test(key);
}

export function sanitizeFileName(rawName: string): string {
  const base = rawName.split(/[\\/]/).pop() ?? 'artifact.bin';
  const cleaned = base
    .normalize('NFKD')
    .replace(/[^\w.\-+]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^\.+/, '');
  return cleaned.slice(0, 140) || 'artifact.bin';
}

export function buildSafeReleaseKey(projectSlug: string, fileName: string): string {
  const safeSlug = projectSlug.toLowerCase().replace(/[^a-z0-9-]/g, '');
  const safeFile = sanitizeFileName(fileName);
  const key = `${safeSlug}/${safeFile}`;
  if (!isSafeR2Key(key)) {
    throw new Error('Invalid R2 object key');
  }
  return key;
}

export function buildSafeMediaKey(projectSlug: string, kind: 'icon' | 'cover' | 'screenshot', ext: string): string {
  const safeSlug = projectSlug.toLowerCase().replace(/[^a-z0-9-]/g, '') || 'general';
  const safeExt = ext.toLowerCase().replace(/[^a-z0-9]/g, '') || 'png';
  const rand = crypto.randomUUID().slice(0, 8);
  const key = `media/${safeSlug}/${kind}-${Date.now()}-${rand}.${safeExt}`;
  if (!isSafeR2Key(key)) {
    throw new Error('Invalid media R2 key');
  }
  return key;
}

export function extFromMime(mime: string, fallbackName: string): string {
  const map: Record<string, string> = {
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/webp': 'webp',
    'image/avif': 'avif',
    'image/svg+xml': 'svg',
    'image/gif': 'gif',
  };
  if (map[mime]) return map[mime];
  const dot = fallbackName.lastIndexOf('.');
  if (dot > 0) return fallbackName.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, '') || 'png';
  return 'png';
}
