import { Hono } from 'hono';
import { requireAdmin } from '../lib/auth';
import {
  type CategoryRow,
  getCategories,
  getPlatforms,
  getProjectRatingStatsMap,
  getSiteSettings,
  parseScreenshots,
  type PlatformRow,
  type ProjectRow,
  type ReleaseRow,
  type ReleaseWithProjectRow,
  serializeCategory,
  serializePlatform,
  serializeProject,
} from '../lib/db';
import {
  ALLOWED_MEDIA_MIMES,
  buildSafeMediaKey,
  buildSafeReleaseKey,
  createCategorySchema,
  createPlanReleaseSchema,
  createPlatformSchema,
  createProjectSchema,
  deleteR2ObjectsSchema,
  extFromMime,
  FEEDBACK_CATEGORIES,
  FEEDBACK_STATUSES,
  isSafeR2Key,
  isValidHttpUrl,
  MAX_DIRECT_RELEASE_BYTES,
  MAX_MEDIA_BYTES,
  RELEASE_CHANNELS,
  RELEASE_STATUSES,
  reorderProjectsSchema,
  sanitizeFileName,
  settingsSchema,
  updateCategorySchema,
  updateFeedbackSchema,
  updatePlatformSchema,
  updateProjectSchema,
  updateReleaseSchema,
} from '../lib/validation';
import { logError, logInfo } from '../lib/logger';

export const adminRoutes = new Hono<{ Bindings: Env; Variables: { adminUser: string } }>();

adminRoutes.use('*', requireAdmin);

async function fileToR2Body(file: File): Promise<ArrayBuffer | ReadableStream> {
  // Always use ArrayBuffer for <= 15 MB (all images & small releases) or when FixedLengthStream isn't available (Node dev proxy)
  if (file.size <= 15 * 1024 * 1024 || typeof FixedLengthStream !== 'function') {
    return file.arrayBuffer();
  }
  const { readable, writable } = new FixedLengthStream(file.size);
  void file.stream().pipeTo(writable);
  return readable;
}

async function listAllR2Objects(bucket: R2Bucket): Promise<R2Object[]> {
  const all: R2Object[] = [];
  let cursor: string | undefined;
  let pages = 0;
  do {
    const page = await bucket.list({ cursor, limit: 500 });
    all.push(...page.objects);
    cursor = page.truncated ? page.cursor : undefined;
    pages += 1;
  } while (cursor && pages < 20);
  return all;
}

async function deleteR2IfUnreferenced(env: Env, key: string): Promise<void> {
  if (!key || !isSafeR2Key(key)) return;
  const [ref, screenshotRows] = await Promise.all([
    env.DB.prepare(
      `SELECT
        (SELECT COUNT(*) FROM projects WHERE icon_key = ? OR cover_key = ?) +
        (SELECT COUNT(*) FROM releases WHERE r2_key = ?) AS refs`
    )
      .bind(key, key, key)
      .first<{ refs: number }>(),
    env.DB.prepare(`SELECT screenshots_json FROM projects WHERE screenshots_json LIKE ?`)
      .bind(`%${key}%`)
      .all<{ screenshots_json: string }>()
      .catch(() => ({ results: [] as { screenshots_json: string }[] })),
  ]);

  const referencedInScreenshots = screenshotRows.results.some((row) =>
    parseScreenshots(row.screenshots_json).includes(key)
  );

  if ((ref?.refs ?? 0) === 0 && !referencedInScreenshots) {
    await env.RELEASES_BUCKET.delete(key);
  }
}

// =========================================================================
// OVERVIEW & PER-APP ANALYTICS
// =========================================================================
adminRoutes.get('/overview', async (c) => {
  const [counts, userReviewCounts, feedbackCounts, projectsRes, releasesRes, ratingsMap, recentReviewsRes, objects, settings] =
    await Promise.all([
      c.env.DB.prepare(
        `SELECT
          (SELECT COUNT(*) FROM projects) AS total_projects,
          (SELECT COUNT(*) FROM projects WHERE is_visible = 1 AND status = 'live') AS live_projects,
          (SELECT COUNT(*) FROM releases) AS total_releases,
          (SELECT COUNT(*) FROM releases WHERE status = 'live') AS live_releases,
          (SELECT COALESCE(SUM(download_count), 0) FROM releases) AS total_downloads`
      ).first<{
        total_projects: number;
        live_projects: number;
        total_releases: number;
        live_releases: number;
        total_downloads: number;
      }>(),
      c.env.DB.prepare(
        `SELECT
          (SELECT COUNT(*) FROM users) AS total_users,
          (SELECT COUNT(*) FROM reviews) AS total_reviews,
          (SELECT COALESCE(ROUND(AVG(rating), 1), 0) FROM reviews) AS avg_rating`
      )
        .first<{ total_users: number; total_reviews: number; avg_rating: number }>()
        .catch(() => ({ total_users: 0, total_reviews: 0, avg_rating: 0 })),
      c.env.DB.prepare(
        `SELECT
          COUNT(*) AS total_feedback,
          SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) AS new_feedback
         FROM feedback_items`
      )
        .first<{ total_feedback: number; new_feedback: number | null }>()
        .catch(() => ({ total_feedback: 0, new_feedback: 0 })),
      c.env.DB.prepare('SELECT * FROM projects ORDER BY sort_order ASC, id ASC').all<ProjectRow>(),
      c.env.DB.prepare(
        `SELECT project_id, version, is_latest, download_count, released_at, id
         FROM releases
         ORDER BY is_latest DESC, released_at DESC, id DESC`
      ).all<{
        project_id: number;
        version: string;
        is_latest: number;
        download_count: number;
        released_at: string;
        id: number;
      }>(),
      getProjectRatingStatsMap(c.env.DB),
      c.env.DB.prepare(
        `SELECT
           r.id, r.project_id, r.user_id, r.rating, r.device_type, r.comment, r.helpful_count,
           r.created_at, r.updated_at,
           p.name AS project_name, p.slug AS project_slug, p.icon_key AS project_icon_key,
           u.name AS user_name, u.email AS user_email, u.avatar_url AS user_avatar
         FROM reviews r
         INNER JOIN projects p ON p.id = r.project_id
         INNER JOIN users u ON u.id = r.user_id
         ORDER BY r.created_at DESC, r.id DESC
         LIMIT 6`
      )
        .all<{
          id: number;
          project_id: number;
          user_id: number;
          rating: number;
          device_type: string;
          comment: string;
          helpful_count: number;
          created_at: string;
          updated_at: string;
          project_name: string;
          project_slug: string;
          project_icon_key: string;
          user_name: string;
          user_email: string;
          user_avatar: string;
        }>()
        .catch(() => ({ results: [] })),
      Promise.race([
        c.env.RELEASES_BUCKET.list({ limit: 250 })
          .then((r) => r.objects)
          .catch(() => [] as R2Object[]),
        new Promise<R2Object[]>((resolve) => setTimeout(() => resolve([]), 500)),
      ]),
      getSiteSettings(c.env.DB),
    ]);

  const relMetaByProject = new Map<
    number,
    { latest_version: string; release_count: number; total_downloads: number }
  >();
  for (const rel of releasesRes.results) {
    const cur = relMetaByProject.get(rel.project_id) ?? {
      latest_version: rel.version,
      release_count: 0,
      total_downloads: 0,
    };
    cur.release_count += 1;
    cur.total_downloads += rel.download_count || 0;
    relMetaByProject.set(rel.project_id, cur);
  }

  const appsAnalytics = projectsRes.results.map((row) => {
    const relMeta = relMetaByProject.get(row.id);
    const ratingStat = ratingsMap.get(row.id);
    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      platform: row.platform,
      status: row.status,
      icon_url: row.icon_key ? `/api/media/${row.icon_key}` : '',
      accent_gradient: row.accent_gradient,
      latest_version: relMeta?.latest_version ?? '',
      release_count: relMeta?.release_count ?? 0,
      total_downloads: relMeta?.total_downloads ?? 0,
      review_count: ratingStat?.review_count ?? 0,
      avg_rating: ratingStat?.avg_rating ?? 0,
    };
  });

  const recentReviews = recentReviewsRes.results.map((r) => ({
    id: r.id,
    project_id: r.project_id,
    project_name: r.project_name,
    project_slug: r.project_slug,
    project_icon_url: r.project_icon_key ? `/api/media/${r.project_icon_key}` : '',
    user_id: r.user_id,
    user_name: r.user_name,
    user_email: r.user_email,
    user_avatar: r.user_avatar,
    rating: r.rating,
    device_type: r.device_type,
    comment: r.comment,
    helpful_count: r.helpful_count,
    created_at: r.created_at,
    updated_at: r.updated_at,
  }));

  const totalBytes = objects.reduce((sum, o) => sum + o.size, 0);

  return c.json({
    adminUser: c.get('adminUser'),
    bucketName: 'pholabs-releases',
    siteName: settings.site_name,
    stats: {
      totalProjects: counts?.total_projects ?? 0,
      liveProjects: counts?.live_projects ?? 0,
      totalReleases: counts?.total_releases ?? 0,
      liveReleases: counts?.live_releases ?? 0,
      totalDownloads: counts?.total_downloads ?? 0,
      totalUsers: userReviewCounts?.total_users ?? 0,
      totalReviews: userReviewCounts?.total_reviews ?? 0,
      avgRating: userReviewCounts?.avg_rating ?? 0,
      newFeedbackCount: feedbackCounts?.new_feedback ?? 0,
      totalFeedbackCount: feedbackCounts?.total_feedback ?? 0,
      r2ObjectCount: objects.length,
      r2TotalBytes: totalBytes,
      r2QuotaBytes: 10 * 1024 * 1024 * 1024,
    },
    appsAnalytics,
    recentReviews,
  });
});

// =========================================================================
// USERS MANAGEMENT
// =========================================================================
adminRoutes.get('/users', async (c) => {
  const q = (c.req.query('q') || '').trim().toLowerCase();
  try {
    const res = q
      ? await c.env.DB.prepare(
          `SELECT
             u.id, u.name, u.email, u.avatar_url, u.created_at, u.updated_at,
             COUNT(r.id) AS review_count,
             COALESCE(ROUND(AVG(r.rating), 1), 0) AS avg_rating
           FROM users u
           LEFT JOIN reviews r ON r.user_id = u.id
           WHERE LOWER(u.name) LIKE ? OR LOWER(u.email) LIKE ?
           GROUP BY u.id
           ORDER BY u.created_at DESC, u.id DESC
           LIMIT 200`
        )
          .bind(`%${q}%`, `%${q}%`)
          .all()
      : await c.env.DB.prepare(
          `SELECT
             u.id, u.name, u.email, u.avatar_url, u.created_at, u.updated_at,
             COUNT(r.id) AS review_count,
             COALESCE(ROUND(AVG(r.rating), 1), 0) AS avg_rating
           FROM users u
           LEFT JOIN reviews r ON r.user_id = u.id
           GROUP BY u.id
           ORDER BY u.created_at DESC, u.id DESC
           LIMIT 200`
        ).all();

    return c.json({ users: res.results });
  } catch {
    return c.json({ users: [] });
  }
});

adminRoutes.delete('/users/:id', async (c) => {
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) {
    return c.json({ error: 'Mã người dùng không hợp lệ.' }, 400);
  }
  const existing = await c.env.DB.prepare('SELECT id, email FROM users WHERE id = ?')
    .bind(id)
    .first<{ id: number; email: string }>();
  if (!existing) {
    return c.json({ error: 'Không tìm thấy người dùng.' }, 404);
  }

  await c.env.DB.prepare('DELETE FROM users WHERE id = ?').bind(id).run();
  logInfo('admin_user_deleted', { userId: id, admin: c.get('adminUser') });
  return c.json({ ok: true });
});

// =========================================================================
// REVIEWS MANAGEMENT (FILTER BY APP, RATING, DEVICE, KEYWORD)
// =========================================================================
adminRoutes.get('/reviews', async (c) => {
  const projectIdParam = c.req.query('project_id');
  const ratingParam = c.req.query('rating');
  const deviceParam = c.req.query('device');
  const q = (c.req.query('q') || '').trim().toLowerCase();

  const conditions: string[] = [];
  const params: unknown[] = [];

  if (projectIdParam && projectIdParam !== 'all') {
    const pid = Number(projectIdParam);
    if (Number.isInteger(pid) && pid > 0) {
      conditions.push('r.project_id = ?');
      params.push(pid);
    }
  }
  if (ratingParam && ratingParam !== 'all') {
    const rt = Number(ratingParam);
    if (Number.isInteger(rt) && rt >= 1 && rt <= 5) {
      conditions.push('r.rating = ?');
      params.push(rt);
    }
  }
  if (deviceParam && (deviceParam === 'phone' || deviceParam === 'desktop' || deviceParam === 'tablet')) {
    conditions.push('r.device_type = ?');
    params.push(deviceParam);
  }
  if (q) {
    conditions.push('(LOWER(r.comment) LIKE ? OR LOWER(u.name) LIKE ? OR LOWER(p.name) LIKE ?)');
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  // For summary distribution, filter by project_id if selected (ignore rating filter so chart shows full app breakdown)
  const distConditions: string[] = [];
  const distParams: unknown[] = [];
  if (projectIdParam && projectIdParam !== 'all') {
    const pid = Number(projectIdParam);
    if (Number.isInteger(pid) && pid > 0) {
      distConditions.push('project_id = ?');
      distParams.push(pid);
    }
  }
  const distWhere = distConditions.length > 0 ? `WHERE ${distConditions.join(' AND ')}` : '';

  try {
    const [reviewsRes, distRes, projectsRes] = await Promise.all([
      c.env.DB.prepare(
        `SELECT
           r.id, r.project_id, r.user_id, r.rating, r.device_type, r.comment, r.helpful_count,
           r.created_at, r.updated_at,
           p.name AS project_name, p.slug AS project_slug, p.icon_key AS project_icon_key,
           u.name AS user_name, u.email AS user_email, u.avatar_url AS user_avatar
         FROM reviews r
         INNER JOIN projects p ON p.id = r.project_id
         INNER JOIN users u ON u.id = r.user_id
         ${whereSql}
         ORDER BY r.created_at DESC, r.id DESC
         LIMIT 200`
      )
        .bind(...params)
        .all<{
          id: number;
          project_id: number;
          user_id: number;
          rating: number;
          device_type: string;
          comment: string;
          helpful_count: number;
          created_at: string;
          updated_at: string;
          project_name: string;
          project_slug: string;
          project_icon_key: string;
          user_name: string;
          user_email: string;
          user_avatar: string;
        }>(),
      c.env.DB.prepare(`SELECT rating, COUNT(*) AS cnt FROM reviews ${distWhere} GROUP BY rating`)
        .bind(...distParams)
        .all<{ rating: number; cnt: number }>(),
      c.env.DB.prepare('SELECT id, name, slug FROM projects ORDER BY sort_order ASC, id ASC').all<{
        id: number;
        name: string;
        slug: string;
      }>(),
    ]);

    const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let total = 0;
    let sum = 0;
    for (const row of distRes.results) {
      if (row.rating >= 1 && row.rating <= 5) {
        distribution[row.rating as 1 | 2 | 3 | 4 | 5] = row.cnt;
        total += row.cnt;
        sum += row.rating * row.cnt;
      }
    }
    const average = total > 0 ? Math.round((sum / total) * 10) / 10 : 0;

    return c.json({
      summary: { average, total, distribution },
      reviews: reviewsRes.results.map((r) => ({
        id: r.id,
        project_id: r.project_id,
        project_name: r.project_name,
        project_slug: r.project_slug,
        project_icon_url: r.project_icon_key ? `/api/media/${r.project_icon_key}` : '',
        user_id: r.user_id,
        user_name: r.user_name,
        user_email: r.user_email,
        user_avatar: r.user_avatar,
        rating: r.rating,
        device_type: r.device_type,
        comment: r.comment,
        helpful_count: r.helpful_count,
        created_at: r.created_at,
        updated_at: r.updated_at,
      })),
      projects: projectsRes.results,
    });
  } catch {
    return c.json({
      summary: { average: 0, total: 0, distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } },
      reviews: [],
      projects: [],
    });
  }
});

adminRoutes.delete('/reviews/:id', async (c) => {
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) {
    return c.json({ error: 'Mã đánh giá không hợp lệ.' }, 400);
  }
  const existing = await c.env.DB.prepare('SELECT id FROM reviews WHERE id = ?')
    .bind(id)
    .first<{ id: number }>();
  if (!existing) {
    return c.json({ error: 'Không tìm thấy đánh giá.' }, 404);
  }
  await c.env.DB.prepare('DELETE FROM reviews WHERE id = ?').bind(id).run();
  logInfo('admin_review_deleted', { reviewId: id, admin: c.get('adminUser') });
  return c.json({ ok: true });
});

// =========================================================================
// FEEDBACK & BUG REPORTS MANAGEMENT
// =========================================================================
adminRoutes.get('/feedback', async (c) => {
  const projectIdParam = c.req.query('project_id')?.trim();
  const categoryParam = c.req.query('category')?.trim().toLowerCase();
  const statusParam = c.req.query('status')?.trim().toLowerCase();
  const q = (c.req.query('q') || '').trim().toLowerCase();

  const conditions: string[] = [];
  const params: unknown[] = [];

  const projectIdNum = projectIdParam && projectIdParam !== 'all' ? Number(projectIdParam) : NaN;
  if (Number.isInteger(projectIdNum) && projectIdNum > 0) {
    conditions.push('f.project_id = ?');
    params.push(projectIdNum);
  }
  if (categoryParam && categoryParam !== 'all' && (FEEDBACK_CATEGORIES as readonly string[]).includes(categoryParam)) {
    conditions.push('f.category = ?');
    params.push(categoryParam);
  }
  if (statusParam && statusParam !== 'all' && (FEEDBACK_STATUSES as readonly string[]).includes(statusParam)) {
    conditions.push('f.status = ?');
    params.push(statusParam);
  }
  if (q) {
    conditions.push(
      '(LOWER(f.message) LIKE ? OR LOWER(f.sender_name) LIKE ? OR LOWER(f.sender_email) LIKE ? OR LOWER(p.name) LIKE ?)'
    );
    const like = `%${q}%`;
    params.push(like, like, like, like);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  try {
    const [itemsRes, countsRes, projectsRes] = await Promise.all([
      c.env.DB.prepare(
        `SELECT
           f.id, f.project_id, f.user_id, f.category, f.sender_name, f.sender_email,
           f.message, f.status, f.admin_note, f.created_at, f.updated_at,
           p.name AS project_name, p.slug AS project_slug
         FROM feedback_items f
         INNER JOIN projects p ON p.id = f.project_id
         ${whereClause}
         ORDER BY
           CASE WHEN f.status = 'new' THEN 0 WHEN f.status = 'reviewed' THEN 1 ELSE 2 END ASC,
           f.created_at DESC,
           f.id DESC
         LIMIT 200`
      )
        .bind(...params)
        .all(),
      c.env.DB.prepare(
        `SELECT
           COUNT(*) AS total,
           SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) AS cnt_new,
           SUM(CASE WHEN status = 'reviewed' THEN 1 ELSE 0 END) AS cnt_reviewed,
           SUM(CASE WHEN status = 'resolved' THEN 1 ELSE 0 END) AS cnt_resolved
         FROM feedback_items`
      ).first<{
        total: number;
        cnt_new: number | null;
        cnt_reviewed: number | null;
        cnt_resolved: number | null;
      }>(),
      c.env.DB.prepare('SELECT id, name, slug FROM projects ORDER BY sort_order ASC, id ASC').all<{
        id: number;
        name: string;
        slug: string;
      }>(),
    ]);

    return c.json({
      counts: {
        total: countsRes?.total ?? 0,
        new: countsRes?.cnt_new ?? 0,
        reviewed: countsRes?.cnt_reviewed ?? 0,
        resolved: countsRes?.cnt_resolved ?? 0,
      },
      items: itemsRes.results,
      projects: projectsRes.results,
    });
  } catch {
    return c.json({
      counts: { total: 0, new: 0, reviewed: 0, resolved: 0 },
      items: [],
      projects: [],
    });
  }
});

adminRoutes.patch('/feedback/:id', async (c) => {
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) {
    return c.json({ error: 'Mã góp ý không hợp lệ.' }, 400);
  }

  const existing = await c.env.DB.prepare(
    `SELECT f.*, p.name AS project_name, p.slug AS project_slug
     FROM feedback_items f
     INNER JOIN projects p ON p.id = f.project_id
     WHERE f.id = ?`
  )
    .bind(id)
    .first<{
      id: number;
      status: string;
      admin_note: string;
    }>();

  if (!existing) {
    return c.json({ error: 'Không tìm thấy góp ý.' }, 404);
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, 400);
  }

  const parsed = updateFeedbackSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? 'Dữ liệu cập nhật không hợp lệ.' }, 400);
  }
  const d = parsed.data;

  await c.env.DB.prepare(
    `UPDATE feedback_items
     SET status = ?, admin_note = ?, updated_at = datetime('now')
     WHERE id = ?`
  )
    .bind(d.status ?? existing.status, d.admin_note ?? existing.admin_note, id)
    .run();

  const updated = await c.env.DB.prepare(
    `SELECT
       f.id, f.project_id, f.user_id, f.category, f.sender_name, f.sender_email,
       f.message, f.status, f.admin_note, f.created_at, f.updated_at,
       p.name AS project_name, p.slug AS project_slug
     FROM feedback_items f
     INNER JOIN projects p ON p.id = f.project_id
     WHERE f.id = ?`
  )
    .bind(id)
    .first();

  logInfo('admin_feedback_updated', { feedbackId: id, status: d.status, admin: c.get('adminUser') });
  return c.json({ item: updated });
});

adminRoutes.delete('/feedback/:id', async (c) => {
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) {
    return c.json({ error: 'Mã góp ý không hợp lệ.' }, 400);
  }
  const existing = await c.env.DB.prepare('SELECT id FROM feedback_items WHERE id = ?')
    .bind(id)
    .first<{ id: number }>();
  if (!existing) {
    return c.json({ error: 'Không tìm thấy góp ý.' }, 404);
  }
  await c.env.DB.prepare('DELETE FROM feedback_items WHERE id = ?').bind(id).run();
  logInfo('admin_feedback_deleted', { feedbackId: id, admin: c.get('adminUser') });
  return c.json({ ok: true });
});

// =========================================================================
// PROJECTS CRUD + REORDER
// =========================================================================
adminRoutes.get('/projects', async (c) => {
  const [projectsRes, relCountsRes] = await Promise.all([
    c.env.DB.prepare('SELECT * FROM projects ORDER BY sort_order ASC, id ASC').all<ProjectRow>(),
    c.env.DB.prepare(
      `SELECT project_id, COUNT(*) AS release_count, COALESCE(SUM(download_count), 0) AS total_downloads
       FROM releases GROUP BY project_id`
    ).all<{ project_id: number; release_count: number; total_downloads: number }>(),
  ]);

  const countsMap = new Map(relCountsRes.results.map((r) => [r.project_id, r]));

  return c.json({
    projects: projectsRes.results.map((row) => ({
      ...serializeProject(row),
      release_count: countsMap.get(row.id)?.release_count ?? 0,
      total_downloads: countsMap.get(row.id)?.total_downloads ?? 0,
    })),
  });
});

adminRoutes.post('/projects', async (c) => {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, 400);
  }

  const parsed = createProjectSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? 'Dữ liệu dự án không hợp lệ.' }, 400);
  }
  const d = parsed.data;

  if (d.icon_key && !isSafeR2Key(d.icon_key)) return c.json({ error: 'Đường dẫn biểu tượng không hợp lệ' }, 400);
  if (d.cover_key && !isSafeR2Key(d.cover_key)) return c.json({ error: 'Đường dẫn ảnh bìa không hợp lệ' }, 400);
  for (const sKey of d.screenshot_keys) {
    if (!isSafeR2Key(sKey)) return c.json({ error: 'Đường dẫn ảnh giao diện không hợp lệ' }, 400);
  }

  let sortOrder = d.sort_order;
  if (sortOrder === undefined) {
    const maxRow = await c.env.DB.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM projects').first<{ m: number }>();
    sortOrder = (maxRow?.m ?? 0) + 10;
  }

  try {
    const inserted = await c.env.DB.prepare(
      `INSERT INTO projects (
        slug, name, tagline, description_md, platform, category_slug, tags_json, status, layout,
        featured_in_hero, repo_url, license, icon_key, cover_key, screenshots_json, accent_gradient,
        sort_order, is_visible, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      RETURNING *`
    )
      .bind(
        d.slug,
        d.name,
        d.tagline,
        d.description_md,
        d.platform,
        d.category_slug,
        JSON.stringify(d.tags),
        d.status,
        d.layout,
        d.featured_in_hero ? 1 : 0,
        d.repo_url,
        d.license,
        d.icon_key,
        d.cover_key,
        JSON.stringify(d.screenshot_keys),
        d.accent_gradient,
        sortOrder,
        d.is_visible ? 1 : 0
      )
      .first<ProjectRow>();

    if (!inserted) return c.json({ error: 'Không thể tạo dự án.' }, 500);
    logInfo('project_created', { id: inserted.id, slug: inserted.slug, user: c.get('adminUser') });
    return c.json({ project: serializeProject(inserted) }, 201);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('UNIQUE') || msg.includes('slug')) {
      return c.json({ error: `Slug "${d.slug}" đã tồn tại. Vui lòng chọn slug khác.` }, 409);
    }
    throw err;
  }
});

adminRoutes.patch('/projects/:id', async (c) => {
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) return c.json({ error: 'Mã dự án không hợp lệ.' }, 400);

  const existing = await c.env.DB.prepare('SELECT * FROM projects WHERE id = ?').bind(id).first<ProjectRow>();
  if (!existing) return c.json({ error: 'Không tìm thấy dự án.' }, 404);

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, 400);
  }

  const parsed = updateProjectSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? 'Dữ liệu cập nhật không hợp lệ.' }, 400);
  }
  const d = parsed.data;

  if (d.icon_key && !isSafeR2Key(d.icon_key)) return c.json({ error: 'Đường dẫn biểu tượng không hợp lệ' }, 400);
  if (d.cover_key && !isSafeR2Key(d.cover_key)) return c.json({ error: 'Đường dẫn ảnh bìa không hợp lệ' }, 400);
  if (d.screenshot_keys) {
    for (const sKey of d.screenshot_keys) {
      if (!isSafeR2Key(sKey)) return c.json({ error: 'Đường dẫn ảnh giao diện không hợp lệ' }, 400);
    }
  }

  const nextIcon = d.icon_key !== undefined ? d.icon_key : existing.icon_key;
  const nextCover = d.cover_key !== undefined ? d.cover_key : existing.cover_key;
  const prevScreenshots = parseScreenshots(existing.screenshots_json);
  const nextScreenshots = d.screenshot_keys !== undefined ? d.screenshot_keys : prevScreenshots;

  try {
    const updated = await c.env.DB.prepare(
      `UPDATE projects SET
        slug = ?,
        name = ?,
        tagline = ?,
        description_md = ?,
        platform = ?,
        category_slug = ?,
        tags_json = ?,
        status = ?,
        layout = ?,
        featured_in_hero = ?,
        repo_url = ?,
        license = ?,
        icon_key = ?,
        cover_key = ?,
        screenshots_json = ?,
        accent_gradient = ?,
        sort_order = ?,
        is_visible = ?,
        updated_at = datetime('now')
       WHERE id = ?
       RETURNING *`
    )
      .bind(
        d.slug ?? existing.slug,
        d.name ?? existing.name,
        d.tagline ?? existing.tagline,
        d.description_md ?? existing.description_md,
        d.platform ?? existing.platform,
        d.category_slug ?? existing.category_slug ?? 'utilities',
        d.tags !== undefined ? JSON.stringify(d.tags) : existing.tags_json,
        d.status ?? existing.status,
        d.layout ?? existing.layout,
        d.featured_in_hero !== undefined ? (d.featured_in_hero ? 1 : 0) : existing.featured_in_hero,
        d.repo_url ?? existing.repo_url,
        d.license ?? existing.license,
        nextIcon,
        nextCover,
        JSON.stringify(nextScreenshots),
        d.accent_gradient ?? existing.accent_gradient,
        d.sort_order ?? existing.sort_order,
        d.is_visible !== undefined ? (d.is_visible ? 1 : 0) : existing.is_visible,
        id
      )
      .first<ProjectRow>();

    if (!updated) return c.json({ error: 'Không thể cập nhật dự án.' }, 500);

    // Clean up replaced media keys asynchronously
    const keysToCheck: string[] = [];
    if (existing.icon_key && existing.icon_key !== nextIcon) keysToCheck.push(existing.icon_key);
    if (existing.cover_key && existing.cover_key !== nextCover) keysToCheck.push(existing.cover_key);
    const nextScreenshotSet = new Set(nextScreenshots);
    for (const oldKey of prevScreenshots) {
      if (!nextScreenshotSet.has(oldKey)) keysToCheck.push(oldKey);
    }
    if (keysToCheck.length > 0) {
      c.executionCtx.waitUntil(
        Promise.all(keysToCheck.map((k) => deleteR2IfUnreferenced(c.env, k))).catch((err) =>
          logError('cleanup_replaced_media_failed', err, { keysToCheck })
        )
      );
    }

    return c.json({ project: serializeProject(updated) });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('UNIQUE') || msg.includes('slug')) {
      return c.json({ error: 'Đường dẫn ứng dụng này đã tồn tại.' }, 409);
    }
    throw err;
  }
});

adminRoutes.delete('/projects/:id', async (c) => {
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) return c.json({ error: 'Mã dự án không hợp lệ.' }, 400);

  const deleteR2 = c.req.query('deleteR2') === 'true';
  const existing = await c.env.DB.prepare('SELECT * FROM projects WHERE id = ?').bind(id).first<ProjectRow>();
  if (!existing) return c.json({ error: 'Không tìm thấy dự án.' }, 404);

  const relKeys = deleteR2
    ? (
        await c.env.DB.prepare('SELECT r2_key FROM releases WHERE project_id = ? AND r2_key != ""')
          .bind(id)
          .all<{ r2_key: string }>()
      ).results.map((r) => r.r2_key)
    : [];

  await c.env.DB.prepare('DELETE FROM projects WHERE id = ?').bind(id).run();

  let deletedR2Count = 0;
  if (deleteR2) {
    const candidateKeys = new Set<string>(relKeys);
    if (existing.icon_key) candidateKeys.add(existing.icon_key);
    if (existing.cover_key) candidateKeys.add(existing.cover_key);
    for (const sk of parseScreenshots(existing.screenshots_json)) {
      candidateKeys.add(sk);
    }

    for (const key of candidateKeys) {
      if (isSafeR2Key(key)) {
        await deleteR2IfUnreferenced(c.env, key);
        deletedR2Count += 1;
      }
    }
  }

  logInfo('project_deleted', { id, slug: existing.slug, deleteR2, deletedR2Count, user: c.get('adminUser') });
  return c.json({ ok: true, deletedR2Count });
});

adminRoutes.post('/projects/reorder', async (c) => {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, 400);
  }

  const parsed = reorderProjectsSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Danh sách sắp xếp không hợp lệ.' }, 400);
  }

  const statements = parsed.data.orderedIds.map((projectId, index) =>
    c.env.DB.prepare(`UPDATE projects SET sort_order = ?, updated_at = datetime('now') WHERE id = ?`).bind(
      (index + 1) * 10,
      projectId
    )
  );

  await c.env.DB.batch(statements);
  return c.json({ ok: true });
});

// =========================================================================
// MEDIA UPLOAD (Icon / Cover / Screenshot -> R2)
// Supports both fast raw-binary upload (Content-Type: image/*) and multipart/form-data
// =========================================================================
adminRoutes.post('/media', async (c) => {
  const rawContentType = (c.req.header('content-type') || '').split(';')[0].trim().toLowerCase();
  let slug = 'general';
  let kind: 'icon' | 'cover' | 'screenshot' = 'cover';
  let mime = '';
  let fileName = 'image.webp';
  let body: ArrayBuffer;

  if (ALLOWED_MEDIA_MIMES.has(rawContentType)) {
    // Fast raw-binary path (skips FormData multipart boundary parsing)
    slug = String(c.req.query('slug') || 'general').trim().toLowerCase();
    const rawKind = String(c.req.query('kind') || 'cover');
    kind = rawKind === 'icon' || rawKind === 'screenshot' ? rawKind : 'cover';
    mime = rawContentType;
    fileName = String(c.req.query('name') || 'image').trim() || 'image';
    body = await c.req.arrayBuffer();
  } else {
    const form = await c.req.formData();
    const file = form.get('file');
    slug = String(form.get('slug') || 'general').trim().toLowerCase();
    const rawKind = String(form.get('kind') || 'cover');
    kind = rawKind === 'icon' || rawKind === 'screenshot' ? rawKind : 'cover';

    if (!(file instanceof File)) {
      return c.json({ error: 'Vui lòng chọn tệp hình ảnh.' }, 400);
    }
    mime = file.type.toLowerCase();
    fileName = file.name;
    body = await file.arrayBuffer();
  }

  if (body.byteLength <= 0 || body.byteLength > MAX_MEDIA_BYTES) {
    return c.json({ error: 'Kích thước ảnh phải nhỏ hơn 10 MB.' }, 400);
  }
  if (!ALLOWED_MEDIA_MIMES.has(mime)) {
    return c.json({ error: `Định dạng ảnh không được hỗ trợ (${mime || 'không xác định'}).` }, 400);
  }

  const ext = extFromMime(mime, fileName);
  const key = buildSafeMediaKey(slug, kind, ext);

  await c.env.RELEASES_BUCKET.put(key, body, {
    httpMetadata: {
      contentType: mime,
      cacheControl: 'public, max-age=31536000, immutable',
    },
  });

  logInfo('media_uploaded', { key, size: body.byteLength, type: mime, user: c.get('adminUser') });
  return c.json({ key, url: `/api/media/${key}`, size: body.byteLength }, 201);
});

// =========================================================================
// RELEASES CRUD + R2 DIRECT & MULTIPART UPLOAD
// =========================================================================
adminRoutes.get('/releases', async (c) => {
  const res = await c.env.DB.prepare(
    `SELECT r.*, p.name AS project_name, p.slug AS project_slug, p.platform AS project_platform
     FROM releases r
     INNER JOIN projects p ON p.id = r.project_id
     ORDER BY r.released_at DESC, r.id DESC`
  ).all<ReleaseWithProjectRow>();

  return c.json({ releases: res.results });
});

// Fetch latest public release metadata + assets from a GitHub repo URL
adminRoutes.get('/github/latest-release', async (c) => {
  const repoRaw = (c.req.query('repo') || '').trim();
  const match = repoRaw.match(/^https?:\/\/(?:www\.)?github\.com\/([^/\s]+)\/([^/\s#?]+)/i);
  if (!match) {
    return c.json({ error: 'Liên kết GitHub không hợp lệ (cần dạng https://github.com/tên-tài-khoản/tên-kho).' }, 400);
  }
  const owner = match[1];
  const repo = match[2].replace(/\.git$/i, '');

  const ghToken = ((c.env as Env & { GITHUB_TOKEN?: string }).GITHUB_TOKEN || '').trim();
  const ghHeaders: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'PhoLabs-Hub/1.0',
  };
  if (ghToken) {
    ghHeaders.Authorization = `Bearer ${ghToken}`;
  }

  let res = await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/releases/latest`, {
    headers: ghHeaders,
  });

  // Fallback to newest release (including pre-releases) if /releases/latest returns 404
  let ghData: Record<string, unknown> | null = null;
  if (res.ok) {
    ghData = (await res.json()) as Record<string, unknown>;
  } else if (res.status === 404) {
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
  } else if (res.status === 403 || res.status === 429) {
    return c.json({ error: 'GitHub tạm giới hạn tốc độ truy vấn. Vui lòng thử lại sau ít phút hoặc dán liên kết trực tiếp.' }, 429);
  }

  if (!ghData) {
    return c.json(
      { error: 'Không tìm thấy bản phát hành công khai nào trên kho GitHub này (hoặc kho đang ở chế độ riêng tư).' },
      404
    );
  }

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
    .filter((a) => a.name && isValidHttpUrl(a.download_url));

  return c.json({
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
  });
});

async function promotePlanProjectIfLiveRelease(
  db: D1Database,
  projectId: number,
  releaseStatus: string,
  hasSource: boolean
): Promise<void> {
  if (releaseStatus !== 'live' || !hasSource) return;
  await db
    .prepare(
      `UPDATE projects SET status = 'live', updated_at = datetime('now') WHERE id = ? AND status = 'plan'`
    )
    .bind(projectId)
    .run();
}

// Create a plan/draft release OR a live external-link release (GitHub Releases / direct URL)
adminRoutes.post('/releases', async (c) => {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, 400);
  }

  const parsed = createPlanReleaseSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? 'Dữ liệu bản phát hành không hợp lệ.' }, 400);
  }
  const d = parsed.data;

  if (d.status === 'live' && !isValidHttpUrl(d.external_url)) {
    return c.json(
      { error: 'Bản phát hành trực tiếp cần có tệp tải lên hoặc liên kết tải ngoài hợp lệ.' },
      400
    );
  }

  const project = await c.env.DB.prepare('SELECT id FROM projects WHERE id = ?').bind(d.project_id).first();
  if (!project) return c.json({ error: 'Không tìm thấy dự án.' }, 404);

  if (d.is_latest) {
    await c.env.DB.prepare('UPDATE releases SET is_latest = 0 WHERE project_id = ?').bind(d.project_id).run();
  }

  const derivedFileName =
    d.file_name ||
    (d.external_url ? decodeURIComponent(d.external_url.split('?')[0].split('/').pop() || '') : '');

  const inserted = await c.env.DB.prepare(
    `INSERT INTO releases (
      project_id, version, channel, status, is_latest, r2_key, external_url, file_name,
      file_size_bytes, sha256, changelog_md, released_at
    ) VALUES (?, ?, ?, ?, ?, '', ?, ?, ?, '', ?, COALESCE(?, datetime('now')))
    RETURNING *`
  )
    .bind(
      d.project_id,
      d.version,
      d.channel,
      d.status,
      d.is_latest ? 1 : 0,
      d.external_url,
      derivedFileName.slice(0, 180),
      d.file_size_bytes || 0,
      d.changelog_md,
      d.released_at || null
    )
    .first<ReleaseRow>();

  await promotePlanProjectIfLiveRelease(
    c.env.DB,
    d.project_id,
    d.status,
    Boolean(d.external_url?.trim())
  );

  return c.json({ release: inserted }, 201);
});

// Single-request upload (< 95 MB) -> R2 + D1
adminRoutes.post('/releases/upload', async (c) => {
  const form = await c.req.formData();
  const file = form.get('file');
  const projectId = Number(form.get('project_id'));
  const version = String(form.get('version') || '').trim();
  const channel = String(form.get('channel') || 'stable').trim();
  const status = String(form.get('status') || 'live').trim();
  const isLatest = String(form.get('is_latest') ?? 'true') === 'true';
  const changelogMd = String(form.get('changelog_md') || '').trim();

  if (!Number.isInteger(projectId) || projectId <= 0) {
    return c.json({ error: 'Vui lòng chọn dự án.' }, 400);
  }
  if (!version || version.length > 64) {
    return c.json({ error: 'Phiên bản không hợp lệ.' }, 400);
  }
  if (!(RELEASE_CHANNELS as readonly string[]).includes(channel)) {
    return c.json({ error: 'Kênh phát hành không hợp lệ.' }, 400);
  }
  if (!(RELEASE_STATUSES as readonly string[]).includes(status)) {
    return c.json({ error: 'Trạng thái không hợp lệ.' }, 400);
  }
  if (!(file instanceof File) || file.size <= 0) {
    return c.json({ error: 'Vui lòng chọn tệp phát hành.' }, 400);
  }
  if (file.size > MAX_DIRECT_RELEASE_BYTES) {
    return c.json(
      { error: 'Tệp lớn hơn 95 MB — vui lòng dùng chế độ Multipart Upload.' },
      413
    );
  }

  const project = await c.env.DB.prepare('SELECT id, slug FROM projects WHERE id = ?')
    .bind(projectId)
    .first<{ id: number; slug: string }>();
  if (!project) return c.json({ error: 'Không tìm thấy dự án.' }, 404);

  const safeFileName = sanitizeFileName(file.name);
  const r2Key = buildSafeReleaseKey(project.slug, safeFileName);

  // Upload with known length (compatible with both Cloudflare Workers and local dev proxy)
  const sha256 = '';
  const body = await fileToR2Body(file);
  await c.env.RELEASES_BUCKET.put(r2Key, body, {
    httpMetadata: {
      contentType: file.type || 'application/octet-stream',
      contentDisposition: `attachment; filename="${safeFileName}"`,
    },
    customMetadata: {
      projectSlug: project.slug,
      version,
    },
  });

  if (isLatest) {
    await c.env.DB.prepare('UPDATE releases SET is_latest = 0 WHERE project_id = ?').bind(project.id).run();
  }

  const inserted = await c.env.DB.prepare(
    `INSERT INTO releases (
      project_id, version, channel, status, is_latest, r2_key, file_name,
      file_size_bytes, sha256, changelog_md, released_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
    RETURNING *`
  )
    .bind(
      project.id,
      version,
      channel,
      status,
      isLatest ? 1 : 0,
      r2Key,
      safeFileName,
      file.size,
      sha256,
      changelogMd
    )
    .first<ReleaseRow>();

  await promotePlanProjectIfLiveRelease(c.env.DB, project.id, status, true);

  logInfo('release_uploaded', {
    releaseId: inserted?.id,
    r2Key,
    size: file.size,
    user: c.get('adminUser'),
  });

  return c.json({ release: inserted }, 201);
});

// R2 Multipart Upload flow for large artifacts (>= 90 MB)
adminRoutes.post('/releases/multipart/start', async (c) => {
  const body = await c.req.json<{ project_id: number; file_name: string; content_type?: string }>();
  const project = await c.env.DB.prepare('SELECT id, slug FROM projects WHERE id = ?')
    .bind(body.project_id)
    .first<{ id: number; slug: string }>();
  if (!project) return c.json({ error: 'Không tìm thấy dự án.' }, 404);

  const safeFileName = sanitizeFileName(body.file_name || 'release.bin');
  const r2Key = buildSafeReleaseKey(project.slug, safeFileName);
  const upload = await c.env.RELEASES_BUCKET.createMultipartUpload(r2Key, {
    httpMetadata: {
      contentType: body.content_type || 'application/octet-stream',
      contentDisposition: `attachment; filename="${safeFileName}"`,
    },
  });

  return c.json({ uploadId: upload.uploadId, key: upload.key, fileName: safeFileName });
});

adminRoutes.put('/releases/multipart/part', async (c) => {
  const key = c.req.query('key') || '';
  const uploadId = c.req.query('uploadId') || '';
  const partNumber = Number(c.req.query('partNumber'));

  if (!isSafeR2Key(key) || !uploadId || !Number.isInteger(partNumber) || partNumber < 1 || partNumber > 10000) {
    return c.json({ error: 'Tham số multipart part không hợp lệ.' }, 400);
  }
  const chunkBuf = await c.req.arrayBuffer();
  if (chunkBuf.byteLength === 0) return c.json({ error: 'Thiếu dữ liệu chunk.' }, 400);

  const upload = c.env.RELEASES_BUCKET.resumeMultipartUpload(key, uploadId);
  const part = await upload.uploadPart(partNumber, chunkBuf);
  return c.json({ partNumber: part.partNumber, etag: part.etag });
});

adminRoutes.post('/releases/multipart/complete', async (c) => {
  const body = await c.req.json<{
    key: string;
    uploadId: string;
    parts: { partNumber: number; etag: string }[];
    project_id: number;
    version: string;
    channel?: string;
    status?: string;
    is_latest?: boolean;
    file_name: string;
    file_size_bytes: number;
    sha256?: string;
    changelog_md?: string;
  }>();

  if (!isSafeR2Key(body.key) || !body.uploadId || !Array.isArray(body.parts) || body.parts.length === 0) {
    return c.json({ error: 'Thông tin hoàn tất multipart không hợp lệ.' }, 400);
  }

  const upload = c.env.RELEASES_BUCKET.resumeMultipartUpload(body.key, body.uploadId);
  await upload.complete(body.parts);

  const isLatest = body.is_latest ?? true;
  if (isLatest) {
    await c.env.DB.prepare('UPDATE releases SET is_latest = 0 WHERE project_id = ?').bind(body.project_id).run();
  }

  const finalMultipartStatus = (RELEASE_STATUSES as readonly string[]).includes(body.status || '')
    ? body.status!
    : 'live';
  const inserted = await c.env.DB.prepare(
    `INSERT INTO releases (
      project_id, version, channel, status, is_latest, r2_key, file_name,
      file_size_bytes, sha256, changelog_md, released_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
    RETURNING *`
  )
    .bind(
      body.project_id,
      body.version.trim(),
      (RELEASE_CHANNELS as readonly string[]).includes(body.channel || '') ? body.channel : 'stable',
      finalMultipartStatus,
      isLatest ? 1 : 0,
      body.key,
      sanitizeFileName(body.file_name),
      body.file_size_bytes || 0,
      (body.sha256 || '').trim().toLowerCase(),
      (body.changelog_md || '').trim()
    )
    .first<ReleaseRow>();

  await promotePlanProjectIfLiveRelease(c.env.DB, body.project_id, finalMultipartStatus, true);

  return c.json({ release: inserted }, 201);
});

adminRoutes.post('/releases/multipart/abort', async (c) => {
  const body = await c.req.json<{ key: string; uploadId: string }>();
  if (!isSafeR2Key(body.key) || !body.uploadId) {
    return c.json({ error: 'Invalid abort request' }, 400);
  }
  const upload = c.env.RELEASES_BUCKET.resumeMultipartUpload(body.key, body.uploadId);
  await upload.abort();
  return c.json({ ok: true });
});

adminRoutes.patch('/releases/:id', async (c) => {
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) return c.json({ error: 'Mã bản phát hành không hợp lệ.' }, 400);

  const existing = await c.env.DB.prepare('SELECT * FROM releases WHERE id = ?').bind(id).first<ReleaseRow>();
  if (!existing) return c.json({ error: 'Không tìm thấy bản phát hành.' }, 404);

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, 400);
  }

  const parsed = updateReleaseSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ.' }, 400);
  }
  const d = parsed.data;

  const nextExternalUrl = d.external_url !== undefined ? d.external_url : existing.external_url ?? '';
  const nextStatus = d.status ?? existing.status;
  if (nextStatus === 'live' && !existing.r2_key && !isValidHttpUrl(nextExternalUrl)) {
    return c.json(
      { error: 'Không thể phát hành trực tiếp khi chưa có tệp cài đặt hoặc liên kết tải ngoài.' },
      400
    );
  }

  if (d.is_latest === true) {
    await c.env.DB.prepare('UPDATE releases SET is_latest = 0 WHERE project_id = ? AND id != ?')
      .bind(existing.project_id, id)
      .run();
  }

  const nextFileName =
    d.file_name !== undefined
      ? d.file_name
      : !existing.file_name && nextExternalUrl
        ? decodeURIComponent(nextExternalUrl.split('?')[0].split('/').pop() || '').slice(0, 180)
        : existing.file_name;

  const updated = await c.env.DB.prepare(
    `UPDATE releases SET
      version = ?,
      channel = ?,
      status = ?,
      is_latest = ?,
      external_url = ?,
      file_name = ?,
      file_size_bytes = ?,
      changelog_md = ?,
      released_at = ?
     WHERE id = ?
     RETURNING *`
  )
    .bind(
      d.version ?? existing.version,
      d.channel ?? existing.channel,
      nextStatus,
      d.is_latest !== undefined ? (d.is_latest ? 1 : 0) : existing.is_latest,
      nextExternalUrl,
      nextFileName,
      d.file_size_bytes !== undefined ? d.file_size_bytes : existing.file_size_bytes,
      d.changelog_md ?? existing.changelog_md,
      d.released_at ?? existing.released_at,
      id
    )
    .first<ReleaseRow>();

  await promotePlanProjectIfLiveRelease(
    c.env.DB,
    existing.project_id,
    nextStatus,
    Boolean(existing.r2_key?.trim() || nextExternalUrl?.trim())
  );

  return c.json({ release: updated });
});

adminRoutes.delete('/releases/:id', async (c) => {
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) return c.json({ error: 'Mã bản phát hành không hợp lệ.' }, 400);

  const existing = await c.env.DB.prepare('SELECT * FROM releases WHERE id = ?').bind(id).first<ReleaseRow>();
  if (!existing) return c.json({ error: 'Không tìm thấy bản phát hành.' }, 404);

  await c.env.DB.prepare('DELETE FROM releases WHERE id = ?').bind(id).run();

  if (existing.r2_key && isSafeR2Key(existing.r2_key)) {
    await deleteR2IfUnreferenced(c.env, existing.r2_key);
  }

  logInfo('release_deleted', { id, r2Key: existing.r2_key, user: c.get('adminUser') });
  return c.json({ ok: true });
});

// =========================================================================
// DYNAMIC PLATFORMS & CATEGORIES (TAXONOMY)
// =========================================================================
adminRoutes.get('/taxonomy', async (c) => {
  const [platforms, categories, platformCountsRes, categoryCountsRes] = await Promise.all([
    getPlatforms(c.env.DB),
    getCategories(c.env.DB),
    c.env.DB.prepare('SELECT platform AS slug, COUNT(*) AS cnt FROM projects GROUP BY platform').all<{
      slug: string;
      cnt: number;
    }>(),
    c.env.DB.prepare('SELECT category_slug AS slug, COUNT(*) AS cnt FROM projects GROUP BY category_slug')
      .all<{ slug: string; cnt: number }>()
      .catch(() => ({ results: [] as { slug: string; cnt: number }[] })),
  ]);

  const pCount = new Map(platformCountsRes.results.map((r) => [r.slug, r.cnt]));
  const cCount = new Map(categoryCountsRes.results.map((r) => [r.slug, r.cnt]));

  return c.json({
    platforms: platforms.map((p) => ({ ...p, project_count: pCount.get(p.slug) ?? 0 })),
    categories: categories.map((cat) => ({ ...cat, project_count: cCount.get(cat.slug) ?? 0 })),
  });
});

adminRoutes.post('/platforms', async (c) => {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, 400);
  }
  const parsed = createPlatformSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? 'Thông tin nền tảng không hợp lệ.' }, 400);
  }
  const d = parsed.data;

  let sortOrder = d.sort_order;
  if (sortOrder === undefined) {
    const maxRow = await c.env.DB.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM platforms').first<{ m: number }>();
    sortOrder = (maxRow?.m ?? 0) + 1;
  }

  try {
    const row = await c.env.DB.prepare(
      `INSERT INTO platforms (slug, name, short_label, icon, sort_order, is_visible, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
       RETURNING *`
    )
      .bind(d.slug, d.name, d.short_label || d.name, d.icon, sortOrder, d.is_visible ? 1 : 0)
      .first<PlatformRow>();
    if (!row) return c.json({ error: 'Không thể tạo nền tảng.' }, 500);
    return c.json({ platform: serializePlatform(row) }, 201);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('UNIQUE')) {
      return c.json({ error: `Slug nền tảng "${d.slug}" đã tồn tại.` }, 409);
    }
    throw err;
  }
});

adminRoutes.patch('/platforms/:id', async (c) => {
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) return c.json({ error: 'Mã nền tảng không hợp lệ.' }, 400);

  const existing = await c.env.DB.prepare('SELECT * FROM platforms WHERE id = ?').bind(id).first<PlatformRow>();
  if (!existing) return c.json({ error: 'Không tìm thấy nền tảng.' }, 404);

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, 400);
  }
  const parsed = updatePlatformSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? 'Dữ liệu cập nhật không hợp lệ.' }, 400);
  }
  const d = parsed.data;
  const nextSlug = d.slug ?? existing.slug;

  try {
    const updated = await c.env.DB.prepare(
      `UPDATE platforms SET
        slug = ?,
        name = ?,
        short_label = ?,
        icon = ?,
        sort_order = ?,
        is_visible = ?,
        updated_at = datetime('now')
       WHERE id = ?
       RETURNING *`
    )
      .bind(
        nextSlug,
        d.name ?? existing.name,
        d.short_label !== undefined ? d.short_label || (d.name ?? existing.name) : existing.short_label,
        d.icon ?? existing.icon,
        d.sort_order ?? existing.sort_order,
        d.is_visible !== undefined ? (d.is_visible ? 1 : 0) : existing.is_visible,
        id
      )
      .first<PlatformRow>();

    if (!updated) return c.json({ error: 'Không thể cập nhật nền tảng.' }, 500);
    if (nextSlug !== existing.slug) {
      await c.env.DB.prepare('UPDATE projects SET platform = ? WHERE platform = ?')
        .bind(nextSlug, existing.slug)
        .run();
    }
    return c.json({ platform: serializePlatform(updated) });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('UNIQUE')) {
      return c.json({ error: `Slug nền tảng "${nextSlug}" đã tồn tại.` }, 409);
    }
    throw err;
  }
});

adminRoutes.post('/platforms/reorder', async (c) => {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Dữ liệu không hợp lệ.' }, 400);
  }
  const parsed = reorderProjectsSchema.safeParse(body);
  if (!parsed.success) return c.json({ error: 'Danh sách sắp xếp không hợp lệ.' }, 400);

  const stmts = parsed.data.orderedIds.map((itemId, idx) =>
    c.env.DB.prepare('UPDATE platforms SET sort_order = ?, updated_at = datetime("now") WHERE id = ?').bind(
      idx + 1,
      itemId
    )
  );
  await c.env.DB.batch(stmts);
  return c.json({ ok: true });
});

adminRoutes.delete('/platforms/:id', async (c) => {
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) return c.json({ error: 'Mã nền tảng không hợp lệ.' }, 400);

  const existing = await c.env.DB.prepare('SELECT * FROM platforms WHERE id = ?').bind(id).first<PlatformRow>();
  if (!existing) return c.json({ error: 'Không tìm thấy nền tảng.' }, 404);

  const inUse = await c.env.DB.prepare('SELECT COUNT(*) AS cnt FROM projects WHERE platform = ?')
    .bind(existing.slug)
    .first<{ cnt: number }>();
  if ((inUse?.cnt ?? 0) > 0) {
    return c.json(
      { error: `Đang có ${inUse?.cnt} ứng dụng thuộc nền tảng "${existing.name}". Hãy đổi nền tảng các ứng dụng đó trước khi xóa.` },
      409
    );
  }

  await c.env.DB.prepare('DELETE FROM platforms WHERE id = ?').bind(id).run();
  return c.json({ ok: true });
});

adminRoutes.post('/categories', async (c) => {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, 400);
  }
  const parsed = createCategorySchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? 'Thông tin thể loại không hợp lệ.' }, 400);
  }
  const d = parsed.data;

  let sortOrder = d.sort_order;
  if (sortOrder === undefined) {
    const maxRow = await c.env.DB.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM categories').first<{ m: number }>();
    sortOrder = (maxRow?.m ?? 0) + 1;
  }

  try {
    const row = await c.env.DB.prepare(
      `INSERT INTO categories (slug, name, description, icon, sort_order, is_visible, show_on_home, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
       RETURNING *`
    )
      .bind(
        d.slug,
        d.name,
        d.description,
        d.icon,
        sortOrder,
        d.is_visible ? 1 : 0,
        d.show_on_home ? 1 : 0
      )
      .first<CategoryRow>();
    if (!row) return c.json({ error: 'Không thể tạo thể loại.' }, 500);
    return c.json({ category: serializeCategory(row) }, 201);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('UNIQUE')) {
      return c.json({ error: `Slug thể loại "${d.slug}" đã tồn tại.` }, 409);
    }
    throw err;
  }
});

adminRoutes.patch('/categories/:id', async (c) => {
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) return c.json({ error: 'Mã thể loại không hợp lệ.' }, 400);

  const existing = await c.env.DB.prepare('SELECT * FROM categories WHERE id = ?').bind(id).first<CategoryRow>();
  if (!existing) return c.json({ error: 'Không tìm thấy thể loại.' }, 404);

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, 400);
  }
  const parsed = updateCategorySchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? 'Dữ liệu cập nhật không hợp lệ.' }, 400);
  }
  const d = parsed.data;
  const nextSlug = d.slug ?? existing.slug;

  try {
    const updated = await c.env.DB.prepare(
      `UPDATE categories SET
        slug = ?,
        name = ?,
        description = ?,
        icon = ?,
        sort_order = ?,
        is_visible = ?,
        show_on_home = ?,
        updated_at = datetime('now')
       WHERE id = ?
       RETURNING *`
    )
      .bind(
        nextSlug,
        d.name ?? existing.name,
        d.description !== undefined ? d.description : existing.description,
        d.icon ?? existing.icon,
        d.sort_order ?? existing.sort_order,
        d.is_visible !== undefined ? (d.is_visible ? 1 : 0) : existing.is_visible,
        d.show_on_home !== undefined ? (d.show_on_home ? 1 : 0) : existing.show_on_home,
        id
      )
      .first<CategoryRow>();

    if (!updated) return c.json({ error: 'Không thể cập nhật thể loại.' }, 500);
    if (nextSlug !== existing.slug) {
      await c.env.DB.prepare('UPDATE projects SET category_slug = ? WHERE category_slug = ?')
        .bind(nextSlug, existing.slug)
        .run();
    }
    return c.json({ category: serializeCategory(updated) });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('UNIQUE')) {
      return c.json({ error: `Slug thể loại "${nextSlug}" đã tồn tại.` }, 409);
    }
    throw err;
  }
});

adminRoutes.post('/categories/reorder', async (c) => {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Dữ liệu không hợp lệ.' }, 400);
  }
  const parsed = reorderProjectsSchema.safeParse(body);
  if (!parsed.success) return c.json({ error: 'Danh sách sắp xếp không hợp lệ.' }, 400);

  const stmts = parsed.data.orderedIds.map((itemId, idx) =>
    c.env.DB.prepare('UPDATE categories SET sort_order = ?, updated_at = datetime("now") WHERE id = ?').bind(
      idx + 1,
      itemId
    )
  );
  await c.env.DB.batch(stmts);
  return c.json({ ok: true });
});

adminRoutes.delete('/categories/:id', async (c) => {
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) return c.json({ error: 'Mã thể loại không hợp lệ.' }, 400);

  const existing = await c.env.DB.prepare('SELECT * FROM categories WHERE id = ?').bind(id).first<CategoryRow>();
  if (!existing) return c.json({ error: 'Không tìm thấy thể loại.' }, 404);

  const inUse = await c.env.DB.prepare('SELECT COUNT(*) AS cnt FROM projects WHERE category_slug = ?')
    .bind(existing.slug)
    .first<{ cnt: number }>();
  if ((inUse?.cnt ?? 0) > 0) {
    return c.json(
      { error: `Đang có ${inUse?.cnt} ứng dụng thuộc thể loại "${existing.name}". Hãy đổi thể loại các ứng dụng đó trước khi xóa.` },
      409
    );
  }

  await c.env.DB.prepare('DELETE FROM categories WHERE id = ?').bind(id).run();
  return c.json({ ok: true });
});

// =========================================================================
// R2 EXPLORER MINI & ORPHAN CLEANUP
// =========================================================================
const IMAGE_KEY_RE = /\.(png|jpe?g|webp|avif|gif|svg)$/i;

adminRoutes.get('/r2/orphans', async (c) => {
  const [objects, projectKeysRes, releaseKeysRes] = await Promise.all([
    listAllR2Objects(c.env.RELEASES_BUCKET),
    c.env.DB.prepare('SELECT id, name, slug, icon_key, cover_key, screenshots_json FROM projects').all<{
      id: number;
      name: string;
      slug: string;
      icon_key: string;
      cover_key: string;
      screenshots_json?: string;
    }>(),
    c.env.DB.prepare(
      `SELECT r.r2_key, r.version, p.name AS project_name, p.slug AS project_slug
       FROM releases r
       INNER JOIN projects p ON p.id = r.project_id
       WHERE r.r2_key != ""`
    ).all<{ r2_key: string; version: string; project_name: string; project_slug: string }>(),
  ]);

  type UsageEntry = {
    projectName: string;
    projectSlug: string;
    role: 'icon' | 'cover' | 'screenshot' | 'release';
    detail?: string;
  };

  const usageMap = new Map<string, UsageEntry[]>();
  const addUsage = (key: string, entry: UsageEntry) => {
    if (!key) return;
    const list = usageMap.get(key) ?? [];
    list.push(entry);
    usageMap.set(key, list);
  };

  for (const p of projectKeysRes.results) {
    if (p.icon_key) {
      addUsage(p.icon_key, { projectName: p.name, projectSlug: p.slug, role: 'icon', detail: 'Biểu tượng' });
    }
    if (p.cover_key) {
      addUsage(p.cover_key, { projectName: p.name, projectSlug: p.slug, role: 'cover', detail: 'Ảnh bìa' });
    }
    const shots = parseScreenshots(p.screenshots_json);
    shots.forEach((sk, idx) => {
      addUsage(sk, {
        projectName: p.name,
        projectSlug: p.slug,
        role: 'screenshot',
        detail: `Ảnh giao diện #${idx + 1}`,
      });
    });
  }
  for (const r of releaseKeysRes.results) {
    if (r.r2_key) {
      addUsage(r.r2_key, {
        projectName: r.project_name,
        projectSlug: r.project_slug,
        role: 'release',
        detail: `Bản v${r.version}`,
      });
    }
  }

  const foldersMap = new Map<string, { prefix: string; count: number; totalBytes: number; orphanCount: number }>();
  const items = objects.map((obj) => {
    const usedBy = usageMap.get(obj.key) ?? [];
    const isOrphan = usedBy.length === 0;
    const slash = obj.key.indexOf('/');
    const prefix = slash > 0 ? obj.key.slice(0, slash + 1) : '(root)';
    const folder = foldersMap.get(prefix) ?? { prefix, count: 0, totalBytes: 0, orphanCount: 0 };
    folder.count += 1;
    folder.totalBytes += obj.size;
    if (isOrphan) folder.orphanCount += 1;
    foldersMap.set(prefix, folder);

    const isImage = obj.key.startsWith('media/') && IMAGE_KEY_RE.test(obj.key);

    return {
      key: obj.key,
      size: obj.size,
      uploaded: obj.uploaded.toISOString(),
      etag: obj.etag,
      isOrphan,
      prefix,
      isImage,
      previewUrl: isImage ? `/api/media/${obj.key}` : null,
      usedBy,
    };
  });

  const orphans = items.filter((i) => i.isOrphan);

  return c.json({
    totalObjects: items.length,
    totalBytes: items.reduce((s, i) => s + i.size, 0),
    orphanCount: orphans.length,
    orphanBytes: orphans.reduce((s, i) => s + i.size, 0),
    folders: Array.from(foldersMap.values()).sort((a, b) => b.totalBytes - a.totalBytes),
    objects: items.sort((a, b) => b.uploaded.localeCompare(a.uploaded)),
  });
});

adminRoutes.delete('/r2/object', async (c) => {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    const singleKey = c.req.query('key');
    body = singleKey ? { keys: [singleKey] } : null;
  }

  const parsed = deleteR2ObjectsSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Danh sách R2 object key không hợp lệ.' }, 400);
  }

  const safeKeys = parsed.data.keys.filter(isSafeR2Key);
  if (safeKeys.length !== parsed.data.keys.length) {
    return c.json({ error: 'Phát hiện R2 object key không an toàn.' }, 400);
  }

  await c.env.RELEASES_BUCKET.delete(safeKeys);
  logInfo('r2_objects_deleted', { count: safeKeys.length, user: c.get('adminUser') });
  return c.json({ ok: true, deleted: safeKeys.length });
});

// =========================================================================
// SITE SETTINGS
// =========================================================================
adminRoutes.get('/settings', async (c) => {
  const settings = await getSiteSettings(c.env.DB);
  return c.json({ settings });
});

adminRoutes.put('/settings', async (c) => {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, 400);
  }

  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? 'Cài đặt không hợp lệ.' }, 400);
  }

  const entries = Object.entries(parsed.data);
  const stmts = entries.map(([key, value]) =>
    c.env.DB.prepare(
      `INSERT INTO site_settings (key, value, updated_at)
       VALUES (?, ?, datetime('now'))
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`
    ).bind(key, value)
  );

  await c.env.DB.batch(stmts);
  logInfo('site_settings_updated', { user: c.get('adminUser') });
  return c.json({ settings: parsed.data });
});
