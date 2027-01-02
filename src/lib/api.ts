import type {
  AdminFeedbackItem,
  AdminFeedbackPayload,
  AdminOverview,
  AdminReviewsPayload,
  AdminUserItem,
  CategoryItem,
  FeedbackCategory,
  FeedbackStatus,
  GithubLatestRelease,
  PlatformItem,
  Project,
  PublicUser,
  R2ExplorerPayload,
  Release,
  ReleaseWithProject,
  ReviewDeviceType,
  ReviewsPayload,
  SitePayload,
  SiteSettings,
  TaxonomyPayload,
} from './types';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    ...init,
  });

  if (!res.ok) {
    if (res.status === 401 && url.startsWith('/api/admin/') && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('pholabs:admin-unauthorized'));
    }
    let msg = `Yêu cầu thất bại (${res.status})`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data.error) msg = data.error;
    } catch {
      // ignore parse failure
    }
    throw new ApiError(msg, res.status);
  }

  return (await res.json()) as T;
}

export const api = {
  // Public
  getSite: () => request<SitePayload>('/api/site'),
  getProjectDetail: (slug: string) =>
    request<{
      settings: SiteSettings;
      platforms?: PlatformItem[];
      categories?: CategoryItem[];
      project: Project;
      releases: Release[];
    }>(`/api/projects/${encodeURIComponent(slug)}`),
  getReleases: (params?: { platform?: string; status?: string }) => {
    const qs = new URLSearchParams();
    if (params?.platform && params.platform !== 'all') qs.set('platform', params.platform);
    if (params?.status && params.status !== 'all') qs.set('status', params.status);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<{ releases: ReleaseWithProject[] }>(`/api/releases${suffix}`);
  },

  // Public Google User Auth & Reviews
  userMe: () =>
    request<{ authenticated: boolean; configured: boolean; user?: PublicUser }>('/api/auth/user/me', {
      cache: 'no-store',
    }),
  userLogout: () => request<{ ok: boolean }>('/api/auth/user/logout', { method: 'POST' }),
  getProjectReviews: (slug: string, device?: string) => {
    const qs = device && device !== 'all' ? `?device=${encodeURIComponent(device)}` : '';
    return request<ReviewsPayload>(`/api/projects/${encodeURIComponent(slug)}/reviews${qs}`);
  },
  submitProjectReview: (
    slug: string,
    payload: { rating: number; device_type: ReviewDeviceType; comment: string }
  ) =>
    request<ReviewsPayload>(`/api/projects/${encodeURIComponent(slug)}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  deleteMyReview: (slug: string) =>
    request<ReviewsPayload>(`/api/projects/${encodeURIComponent(slug)}/reviews/me`, {
      method: 'DELETE',
    }),
  voteReview: (reviewId: number, helpful: boolean) =>
    request<{ reviewId: number; helpful_count: number; user_vote: 'yes' | 'no' | null }>(
      `/api/reviews/${reviewId}/vote`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ helpful }),
      }
    ),
  submitProjectFeedback: (
    slug: string,
    payload: {
      category: FeedbackCategory;
      sender_name?: string;
      sender_email?: string;
      message: string;
    }
  ) =>
    request<{ ok: boolean; id: number }>(`/api/projects/${encodeURIComponent(slug)}/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  // Admin Auth
  me: () => request<{ authenticated: boolean; username?: string; expiresAt?: number }>('/api/auth/me'),
  login: (username: string, password: string) =>
    request<{ authenticated: boolean; username: string }>('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    }),
  logout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  // Admin overview
  getAdminOverview: () => request<AdminOverview>('/api/admin/overview'),

  // Admin users
  getAdminUsers: (q?: string) => {
    const qs = q?.trim() ? `?q=${encodeURIComponent(q.trim())}` : '';
    return request<{ users: AdminUserItem[] }>(`/api/admin/users${qs}`);
  },
  deleteAdminUser: (id: number) =>
    request<{ ok: boolean }>(`/api/admin/users/${id}`, { method: 'DELETE' }),

  // Admin reviews
  getAdminReviews: (params?: { project_id?: string; rating?: string; device?: string; q?: string }) => {
    const qs = new URLSearchParams();
    if (params?.project_id && params.project_id !== 'all') qs.set('project_id', params.project_id);
    if (params?.rating && params.rating !== 'all') qs.set('rating', params.rating);
    if (params?.device && params.device !== 'all') qs.set('device', params.device);
    if (params?.q?.trim()) qs.set('q', params.q.trim());
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<AdminReviewsPayload>(`/api/admin/reviews${suffix}`);
  },
  deleteAdminReview: (id: number) =>
    request<{ ok: boolean }>(`/api/admin/reviews/${id}`, { method: 'DELETE' }),

  // Admin feedback
  getAdminFeedback: (params?: {
    project_id?: string;
    category?: string;
    status?: string;
    q?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params?.project_id && params.project_id !== 'all') qs.set('project_id', params.project_id);
    if (params?.category && params.category !== 'all') qs.set('category', params.category);
    if (params?.status && params.status !== 'all') qs.set('status', params.status);
    if (params?.q?.trim()) qs.set('q', params.q.trim());
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<AdminFeedbackPayload>(`/api/admin/feedback${suffix}`);
  },
  updateAdminFeedback: (
    id: number,
    payload: { status?: FeedbackStatus; admin_note?: string }
  ) =>
    request<{ item: AdminFeedbackItem }>(`/api/admin/feedback/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  deleteAdminFeedback: (id: number) =>
    request<{ ok: boolean }>(`/api/admin/feedback/${id}`, { method: 'DELETE' }),

  // Admin projects
  getAdminProjects: () => request<{ projects: Project[] }>('/api/admin/projects'),
  createProject: (payload: Record<string, unknown>) =>
    request<{ project: Project }>('/api/admin/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  updateProject: (id: number, payload: Record<string, unknown>) =>
    request<{ project: Project }>(`/api/admin/projects/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  deleteProject: (id: number, deleteR2: boolean) =>
    request<{ ok: boolean; deletedR2Count: number }>(
      `/api/admin/projects/${id}?deleteR2=${deleteR2 ? 'true' : 'false'}`,
      { method: 'DELETE' }
    ),
  reorderProjects: (orderedIds: number[]) =>
    request<{ ok: boolean }>('/api/admin/projects/reorder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderedIds }),
    }),

  // Admin media (fast raw-binary upload; skips FormData multipart overhead)
  uploadMedia: (file: File, slug: string, kind: 'icon' | 'cover' | 'screenshot') => {
    const qs = new URLSearchParams({
      slug: slug || 'general',
      kind,
      name: file.name || `${kind}.webp`,
    });
    return request<{ key: string; url: string; size: number }>(`/api/admin/media?${qs.toString()}`, {
      method: 'POST',
      headers: {
        'Content-Type': file.type || 'application/octet-stream',
      },
      body: file,
    });
  },

  // Admin releases
  getAdminReleases: () => request<{ releases: ReleaseWithProject[] }>('/api/admin/releases'),
  fetchGithubLatestRelease: async (repoUrl: string): Promise<{ release: GithubLatestRelease }> => {
    // Try direct browser fetch first (GitHub API supports CORS `*` and uses the admin's own IP,
    // avoiding Cloudflare Workers' shared egress IP rate limit on unauthenticated api.github.com).
    const match = repoUrl.trim().match(/^https?:\/\/(?:www\.)?github\.com\/([^/\s]+)\/([^/\s#?]+)/i);
    if (match) {
      const owner = match[1];
      const repo = match[2].replace(/\.git$/i, '');
      const ghHeaders = { Accept: 'application/vnd.github+json' };
      try {
        let ghData: Record<string, unknown> | null = null;
        const latestRes = await fetch(
          `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/releases/latest`,
          { headers: ghHeaders }
        );
        if (latestRes.ok) {
          ghData = (await latestRes.json()) as Record<string, unknown>;
        } else if (latestRes.status === 404) {
          const listRes = await fetch(
            `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/releases?per_page=1`,
            { headers: ghHeaders }
          );
          if (listRes.ok) {
            const list = (await listRes.json()) as Record<string, unknown>[];
            if (Array.isArray(list) && list.length > 0) {
              ghData = list[0];
            }
          }
        }
        if (ghData) {
          const tagName = String(ghData.tag_name || '').trim();
          const version = tagName.replace(/^v/i, '') || '1.0.0';
          const rawAssets = Array.isArray(ghData.assets) ? ghData.assets : [];
          const assets = rawAssets
            .map((a) => {
              const item = a as Record<string, unknown>;
              return {
                name: String(item.name || ''),
                size: Number(item.size || 0),
                download_url: String(item.browser_download_url || ''),
              };
            })
            .filter((a) => a.name && /^https?:\/\//i.test(a.download_url));

          return {
            release: {
              tag_name: tagName,
              version,
              name: String(ghData.name || tagName || version),
              body: String(ghData.body || '').trim(),
              html_url: String(ghData.html_url || ''),
              published_at: String(ghData.published_at || ''),
              prerelease: Boolean(ghData.prerelease),
              assets,
            },
          };
        }
      } catch {
        // Fall through to Worker proxy (supports GITHUB_TOKEN secret if configured)
      }
    }

    return request<{ release: GithubLatestRelease }>(
      `/api/admin/github/latest-release?repo=${encodeURIComponent(repoUrl)}`
    );
  },
  createPlanRelease: (payload: Record<string, unknown>) =>
    request<{ release: Release }>('/api/admin/releases', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  uploadReleaseDirect: (formData: FormData) =>
    request<{ release: Release }>('/api/admin/releases/upload', {
      method: 'POST',
      body: formData,
    }),
  startMultipartRelease: (payload: { project_id: number; file_name: string; content_type: string }) =>
    request<{ uploadId: string; key: string; fileName: string }>('/api/admin/releases/multipart/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  uploadMultipartPart: (key: string, uploadId: string, partNumber: number, chunk: Blob) => {
    const qs = new URLSearchParams({ key, uploadId, partNumber: String(partNumber) });
    return request<{ partNumber: number; etag: string }>(`/api/admin/releases/multipart/part?${qs.toString()}`, {
      method: 'PUT',
      body: chunk,
    });
  },
  completeMultipartRelease: (payload: Record<string, unknown>) =>
    request<{ release: Release }>('/api/admin/releases/multipart/complete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  abortMultipartRelease: (key: string, uploadId: string) =>
    request<{ ok: boolean }>('/api/admin/releases/multipart/abort', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key, uploadId }),
    }),
  updateRelease: (id: number, payload: Record<string, unknown>) =>
    request<{ release: Release }>(`/api/admin/releases/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  deleteRelease: (id: number) =>
    request<{ ok: boolean }>(`/api/admin/releases/${id}`, { method: 'DELETE' }),

  // Admin file explorer
  getR2Explorer: () => request<R2ExplorerPayload>('/api/admin/r2/orphans'),
  deleteR2Objects: (keys: string[]) =>
    request<{ ok: boolean; deleted: number }>('/api/admin/r2/object', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ keys }),
    }),

  // Admin taxonomy (platforms & categories)
  getAdminTaxonomy: () => request<TaxonomyPayload>('/api/admin/taxonomy'),
  createPlatform: (payload: Record<string, unknown>) =>
    request<{ platform: PlatformItem }>('/api/admin/platforms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  updatePlatform: (id: number, payload: Record<string, unknown>) =>
    request<{ platform: PlatformItem }>(`/api/admin/platforms/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  deletePlatform: (id: number) =>
    request<{ ok: boolean }>(`/api/admin/platforms/${id}`, { method: 'DELETE' }),
  reorderPlatforms: (orderedIds: number[]) =>
    request<{ ok: boolean }>('/api/admin/platforms/reorder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderedIds }),
    }),
  createCategory: (payload: Record<string, unknown>) =>
    request<{ category: CategoryItem }>('/api/admin/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  updateCategory: (id: number, payload: Record<string, unknown>) =>
    request<{ category: CategoryItem }>(`/api/admin/categories/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  deleteCategory: (id: number) =>
    request<{ ok: boolean }>(`/api/admin/categories/${id}`, { method: 'DELETE' }),
  reorderCategories: (orderedIds: number[]) =>
    request<{ ok: boolean }>('/api/admin/categories/reorder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderedIds }),
    }),

  // Admin settings
  getSettings: () => request<{ settings: SiteSettings }>('/api/admin/settings'),
  updateSettings: (settings: SiteSettings) =>
    request<{ settings: SiteSettings }>('/api/admin/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings),
    }),
};
