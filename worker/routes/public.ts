import { Hono } from 'hono';
import {
  getCategories,
  getPlatforms,
  getProjectRatingStatsMap,
  getSiteSettings,
  type ProjectRow,
  type ReleaseRow,
  type ReleaseWithProjectRow,
  serializeProject,
} from '../lib/db';
import { isSafeR2Key, isValidHttpUrl } from '../lib/validation';
import { recordUniqueDownload } from '../lib/downloadCounter';

function applyR2HttpMetadata(headers: Headers, object: R2Object) {
  const meta = object.httpMetadata;
  if (!meta) return;
  if (meta.contentType) headers.set('Content-Type', meta.contentType);
  if (meta.contentLanguage) headers.set('Content-Language', meta.contentLanguage);
  if (meta.contentDisposition) headers.set('Content-Disposition', meta.contentDisposition);
  if (meta.contentEncoding) headers.set('Content-Encoding', meta.contentEncoding);
  if (meta.cacheControl) headers.set('Cache-Control', meta.cacheControl);
}

export const publicRoutes = new Hono<{ Bindings: Env }>();

publicRoutes.get('/site', async (c) => {
  const [settings, platforms, categories, projectsRes, latestReleasesRes, metricsRes, ratingsMap] = await Promise.all([
    getSiteSettings(c.env.DB),
    getPlatforms(c.env.DB, { onlyVisible: true }),
    getCategories(c.env.DB, { onlyVisible: true }),
    c.env.DB.prepare(
      `SELECT * FROM projects
       WHERE is_visible = 1 AND status != 'draft'
       ORDER BY sort_order ASC, id ASC`
    ).all<ProjectRow>(),
    c.env.DB.prepare(
      `SELECT r.*
       FROM releases r
       INNER JOIN projects p ON p.id = r.project_id
       WHERE p.is_visible = 1 AND r.status IN ('live', 'plan')
       ORDER BY r.is_latest DESC, r.released_at DESC, r.id DESC`
    ).all<ReleaseRow>(),
    c.env.DB.prepare(
      `SELECT
         (SELECT COUNT(*) FROM projects WHERE is_visible = 1 AND status != 'draft') AS total_projects,
         (SELECT COUNT(*) FROM projects WHERE is_visible = 1 AND status = 'live') AS live_projects,
         (SELECT COALESCE(SUM(download_count), 0) FROM releases) AS total_downloads,
         (SELECT COUNT(*) FROM releases WHERE status = 'live') AS live_releases`
    ).first<{
      total_projects: number;
      live_projects: number;
      total_downloads: number;
      live_releases: number;
    }>(),
    getProjectRatingStatsMap(c.env.DB),
  ]);

  const latestByProject = new Map<number, ReleaseRow>();
  for (const rel of latestReleasesRes.results) {
    if (!latestByProject.has(rel.project_id)) {
      latestByProject.set(rel.project_id, rel);
    }
  }

  const projects = projectsRes.results.map((row) => {
    const stat = ratingsMap.get(row.id);
    return {
      ...serializeProject(row),
      latest_release: latestByProject.get(row.id) ?? null,
      avg_rating: stat?.avg_rating ?? 0,
      review_count: stat?.review_count ?? 0,
    };
  });

  const heroProjects = projects.filter((p) => p.featured_in_hero).slice(0, 3);

  c.header('Cache-Control', 'public, max-age=15');
  return c.json({
    settings,
    platforms,
    categories,
    projects,
    heroProjects,
    metrics: {
      totalProjects: metricsRes?.total_projects ?? projects.length,
      liveProjects: metricsRes?.live_projects ?? 0,
      totalDownloads: metricsRes?.total_downloads ?? 0,
      liveReleases: metricsRes?.live_releases ?? 0,
    },
  });
});

publicRoutes.get('/projects/:slug', async (c) => {
  const slug = c.req.param('slug').trim().toLowerCase();
  const project = await c.env.DB.prepare(
    `SELECT * FROM projects WHERE slug = ? AND is_visible = 1 AND status != 'draft'`
  )
    .bind(slug)
    .first<ProjectRow>();

  if (!project) {
    return c.json({ error: 'Không tìm thấy dự án.' }, 404);
  }

  const [releasesRes, settings, platforms, categories] = await Promise.all([
    c.env.DB.prepare(
      `SELECT * FROM releases
       WHERE project_id = ? AND status IN ('live', 'plan')
       ORDER BY is_latest DESC, released_at DESC, id DESC`
    )
      .bind(project.id)
      .all<ReleaseRow>(),
    getSiteSettings(c.env.DB),
    getPlatforms(c.env.DB, { onlyVisible: true }),
    getCategories(c.env.DB, { onlyVisible: true }),
  ]);

  return c.json({
    settings,
    platforms,
    categories,
    project: serializeProject(project),
    releases: releasesRes.results,
  });
});

publicRoutes.get('/releases', async (c) => {
  const platform = c.req.query('platform')?.trim().toLowerCase();
  const status = c.req.query('status')?.trim().toLowerCase();

  const conditions = [`p.is_visible = 1`, `p.status != 'draft'`, `r.status IN ('live', 'plan')`];
  const params: unknown[] = [];

  if (platform && platform !== 'all') {
    if (platform === 'web-cli') {
      conditions.push(`p.platform IN ('web', 'cli', 'lib')`);
    } else {
      conditions.push(`p.platform = ?`);
      params.push(platform);
    }
  }

  if (status && status !== 'all') {
    conditions.push(`r.status = ?`);
    params.push(status);
  }

  const sql = `
    SELECT r.*, p.name AS project_name, p.slug AS project_slug, p.platform AS project_platform
    FROM releases r
    INNER JOIN projects p ON p.id = r.project_id
    WHERE ${conditions.join(' AND ')}
    ORDER BY
      CASE WHEN r.status = 'live' THEN 0 ELSE 1 END ASC,
      r.is_latest DESC,
      r.released_at DESC,
      r.id DESC
  `;

  const res = await c.env.DB.prepare(sql).bind(...params).all<ReleaseWithProjectRow>();
  c.header('Cache-Control', 'public, max-age=15');
  return c.json({ releases: res.results });
});

publicRoutes.get('/download/:releaseId', async (c) => {
  const id = Number(c.req.param('releaseId'));
  if (!Number.isInteger(id) || id <= 0) {
    return c.json({ error: 'Mã bản phát hành không hợp lệ.' }, 400);
  }

  const release = await c.env.DB.prepare(
    `SELECT r.*
     FROM releases r
     INNER JOIN projects p ON p.id = r.project_id
     WHERE r.id = ? AND r.status = 'live' AND p.is_visible = 1`
  )
    .bind(id)
    .first<ReleaseRow>();

  const hasR2 = Boolean(release && release.r2_key && isSafeR2Key(release.r2_key));
  const hasExternal = Boolean(release && isValidHttpUrl(release.external_url));

  if (!release || (!hasR2 && !hasExternal)) {
    return c.json({ error: 'Bản phát hành chưa sẵn sàng để tải xuống.' }, 404);
  }

  const settings = await getSiteSettings(c.env.DB);

  // External link release (e.g., GitHub Releases / direct URL) -> deduped count + 302 redirect
  if (!hasR2 && hasExternal && release.external_url) {
    c.executionCtx.waitUntil(recordUniqueDownload(c.env, c.req.raw, release.id));
    return c.redirect(release.external_url.trim(), 302);
  }

  // Optional redirect to custom public R2 domain if configured
  const customDomain = settings.r2_public_domain.trim();
  if (customDomain) {
    const base = /^https?:\/\//i.test(customDomain) ? customDomain.replace(/\/+$/, '') : `https://${customDomain}`;
    c.executionCtx.waitUntil(recordUniqueDownload(c.env, c.req.raw, release.id));
    return c.redirect(`${base}/${release.r2_key}`, 302);
  }

  const object = await c.env.RELEASES_BUCKET.get(release.r2_key);
  if (!object) {
    return c.json(
      {
        error: `Tệp cài đặt "${release.file_name || release.r2_key}" hiện chưa được tải lên hệ thống.`,
      },
      404
    );
  }

  // Only count once the R2 object is confirmed deliverable
  c.executionCtx.waitUntil(recordUniqueDownload(c.env, c.req.raw, release.id));

  const headers = new Headers();
  applyR2HttpMetadata(headers, object);
  headers.set('ETag', object.httpEtag);
  headers.set('Content-Length', String(object.size));
  headers.set('Content-Type', headers.get('Content-Type') || 'application/octet-stream');
  const safeName = (release.file_name || release.r2_key.split('/').pop() || 'release.bin').replace(/"/g, '');
  headers.set('Content-Disposition', `attachment; filename="${safeName}"`);
  headers.set('Cache-Control', 'public, max-age=3600');
  headers.set('X-Content-Type-Options', 'nosniff');

  return new Response(object.body, { headers });
});

publicRoutes.get('/media/*', async (c) => {
  const fullPath = new URL(c.req.url).pathname;
  const key = decodeURIComponent(fullPath.replace(/^\/api\/media\//, ''));
  if (!key || !key.startsWith('media/') || !isSafeR2Key(key)) {
    return c.json({ error: 'Đường dẫn hình ảnh không hợp lệ.' }, 400);
  }

  // Check Cloudflare Edge Cache first (immutable keys)
  const edgeCache =
    typeof caches !== 'undefined' && 'default' in caches
      ? (caches as unknown as { default: Cache }).default
      : null;
  const cacheKey = new Request(c.req.url, { method: 'GET' });
  if (edgeCache) {
    const cached = await edgeCache.match(cacheKey).catch(() => undefined);
    if (cached) return cached;
  }

  const object = await c.env.RELEASES_BUCKET.get(key);
  if (!object) {
    return c.json({ error: 'Không tìm thấy hình ảnh.' }, 404);
  }

  const ifNoneMatch = c.req.header('if-none-match');
  if (ifNoneMatch && ifNoneMatch === object.httpEtag) {
    return new Response(null, { status: 304 });
  }

  const headers = new Headers();
  applyR2HttpMetadata(headers, object);
  headers.set('ETag', object.httpEtag);
  headers.set('Content-Length', String(object.size));
  headers.set('Cache-Control', 'public, max-age=31536000, immutable');
  headers.set('X-Content-Type-Options', 'nosniff');

  const response = new Response(object.body, { headers });
  if (edgeCache) {
    c.executionCtx.waitUntil(edgeCache.put(cacheKey, response.clone()).catch(() => {}));
  }
  return response;
});
