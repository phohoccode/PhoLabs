import { Hono } from 'hono';
import { requireAdmin } from '../lib/auth';
import {
  getSiteSettings,
  parseScreenshots,
  type ProjectRow,
  type ReleaseRow,
  type ReleaseWithProjectRow,
  serializeProject,
  sha256Hex,
} from '../lib/db';
import {
  ALLOWED_MEDIA_MIMES,
  buildSafeMediaKey,
  buildSafeReleaseKey,
  createPlanReleaseSchema,
  createProjectSchema,
  deleteR2ObjectsSchema,
  extFromMime,
  isSafeR2Key,
  MAX_DIRECT_RELEASE_BYTES,
  MAX_MEDIA_BYTES,
  RELEASE_CHANNELS,
  RELEASE_STATUSES,
  reorderProjectsSchema,
  sanitizeFileName,
  settingsSchema,
  updateProjectSchema,
  updateReleaseSchema,
} from '../lib/validation';
import { logError, logInfo } from '../lib/logger';

export const adminRoutes = new Hono<{ Bindings: Env; Variables: { adminUser: string } }>();

adminRoutes.use('*', requireAdmin);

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
// OVERVIEW
// =========================================================================
adminRoutes.get('/overview', async (c) => {
  const [counts, objects, settings] = await Promise.all([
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
    listAllR2Objects(c.env.RELEASES_BUCKET),
    getSiteSettings(c.env.DB),
  ]);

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
      r2ObjectCount: objects.length,
      r2TotalBytes: totalBytes,
      r2QuotaBytes: 10 * 1024 * 1024 * 1024, // 10 GB Free Tier
    },
  });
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
    return c.json({ error: 'JSON không hợp lệ.' }, 400);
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
        slug, name, tagline, description_md, platform, tags_json, status, layout,
        featured_in_hero, repo_url, license, icon_key, cover_key, screenshots_json, accent_gradient,
        sort_order, is_visible, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      RETURNING *`
    )
      .bind(
        d.slug,
        d.name,
        d.tagline,
        d.description_md,
        d.platform,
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
  if (!Number.isInteger(id) || id <= 0) return c.json({ error: 'Project ID không hợp lệ.' }, 400);

  const existing = await c.env.DB.prepare('SELECT * FROM projects WHERE id = ?').bind(id).first<ProjectRow>();
  if (!existing) return c.json({ error: 'Không tìm thấy dự án.' }, 404);

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'JSON không hợp lệ.' }, 400);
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
      return c.json({ error: 'Slug đã tồn tại.' }, 409);
    }
    throw err;
  }
});

adminRoutes.delete('/projects/:id', async (c) => {
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) return c.json({ error: 'Project ID không hợp lệ.' }, 400);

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
    return c.json({ error: 'JSON không hợp lệ.' }, 400);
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
// =========================================================================
adminRoutes.post('/media', async (c) => {
  const form = await c.req.formData();
  const file = form.get('file');
  const slug = String(form.get('slug') || 'general').trim().toLowerCase();
  const rawKind = String(form.get('kind') || 'cover');
  const kind: 'icon' | 'cover' | 'screenshot' =
    rawKind === 'icon' || rawKind === 'screenshot' ? rawKind : 'cover';

  if (!(file instanceof File)) {
    return c.json({ error: 'Vui lòng chọn tệp hình ảnh.' }, 400);
  }
  if (file.size <= 0 || file.size > MAX_MEDIA_BYTES) {
    return c.json({ error: 'Kích thước ảnh phải nhỏ hơn 10 MB.' }, 400);
  }
  if (!ALLOWED_MEDIA_MIMES.has(file.type)) {
    return c.json({ error: `Định dạng ảnh không được hỗ trợ (${file.type || 'unknown'}).` }, 400);
  }

  const ext = extFromMime(file.type, file.name);
  const key = buildSafeMediaKey(slug, kind, ext);

  await c.env.RELEASES_BUCKET.put(key, file.stream(), {
    httpMetadata: {
      contentType: file.type,
      cacheControl: 'public, max-age=31536000, immutable',
    },
  });

  logInfo('media_uploaded', { key, size: file.size, type: file.type, user: c.get('adminUser') });
  return c.json({ key, url: `/api/media/${key}`, size: file.size }, 201);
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

// Create a plan/draft release without uploading a binary yet
adminRoutes.post('/releases', async (c) => {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'JSON không hợp lệ.' }, 400);
  }

  const parsed = createPlanReleaseSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? 'Dữ liệu release không hợp lệ.' }, 400);
  }
  const d = parsed.data;

  const project = await c.env.DB.prepare('SELECT id FROM projects WHERE id = ?').bind(d.project_id).first();
  if (!project) return c.json({ error: 'Không tìm thấy dự án.' }, 404);

  if (d.is_latest) {
    await c.env.DB.prepare('UPDATE releases SET is_latest = 0 WHERE project_id = ?').bind(d.project_id).run();
  }

  const inserted = await c.env.DB.prepare(
    `INSERT INTO releases (
      project_id, version, channel, status, is_latest, r2_key, file_name,
      file_size_bytes, sha256, changelog_md, released_at
    ) VALUES (?, ?, ?, ?, ?, '', ?, 0, '', ?, COALESCE(?, datetime('now')))
    RETURNING *`
  )
    .bind(
      d.project_id,
      d.version,
      d.channel,
      d.status,
      d.is_latest ? 1 : 0,
      d.file_name,
      d.changelog_md,
      d.released_at || null
    )
    .first<ReleaseRow>();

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
  let sha256 = String(form.get('sha256') || '').trim().toLowerCase();

  if (!Number.isInteger(projectId) || projectId <= 0) {
    return c.json({ error: 'Vui lòng chọn dự án.' }, 400);
  }
  if (!version || version.length > 64) {
    return c.json({ error: 'Phiên bản không hợp lệ.' }, 400);
  }
  if (!(RELEASE_CHANNELS as readonly string[]).includes(channel)) {
    return c.json({ error: 'Channel không hợp lệ.' }, 400);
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

  // Stream to R2 directly if client already provided valid SHA-256 (avoids buffering up to 95 MB in Worker RAM)
  const shaProvidedValid = /^[0-9a-f]{64}$/.test(sha256);
  if (shaProvidedValid) {
    await c.env.RELEASES_BUCKET.put(r2Key, file.stream(), {
      httpMetadata: {
        contentType: file.type || 'application/octet-stream',
        contentDisposition: `attachment; filename="${safeFileName}"`,
      },
      customMetadata: {
        projectSlug: project.slug,
        version,
        sha256,
      },
    });
  } else {
    // Only hash server-side for small files when client did not provide SHA-256
    const buf = await file.arrayBuffer();
    sha256 = await sha256Hex(buf);
    await c.env.RELEASES_BUCKET.put(r2Key, buf, {
      httpMetadata: {
        contentType: file.type || 'application/octet-stream',
        contentDisposition: `attachment; filename="${safeFileName}"`,
      },
      customMetadata: {
        projectSlug: project.slug,
        version,
        sha256,
      },
    });
  }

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
  if (!c.req.raw.body) return c.json({ error: 'Thiếu dữ liệu chunk.' }, 400);

  const upload = c.env.RELEASES_BUCKET.resumeMultipartUpload(key, uploadId);
  const part = await upload.uploadPart(partNumber, c.req.raw.body);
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
      (RELEASE_STATUSES as readonly string[]).includes(body.status || '') ? body.status : 'live',
      isLatest ? 1 : 0,
      body.key,
      sanitizeFileName(body.file_name),
      body.file_size_bytes || 0,
      (body.sha256 || '').trim().toLowerCase(),
      (body.changelog_md || '').trim()
    )
    .first<ReleaseRow>();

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
  if (!Number.isInteger(id) || id <= 0) return c.json({ error: 'Release ID không hợp lệ.' }, 400);

  const existing = await c.env.DB.prepare('SELECT * FROM releases WHERE id = ?').bind(id).first<ReleaseRow>();
  if (!existing) return c.json({ error: 'Không tìm thấy bản phát hành.' }, 404);

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'JSON không hợp lệ.' }, 400);
  }

  const parsed = updateReleaseSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ.' }, 400);
  }
  const d = parsed.data;

  if (d.is_latest === true) {
    await c.env.DB.prepare('UPDATE releases SET is_latest = 0 WHERE project_id = ? AND id != ?')
      .bind(existing.project_id, id)
      .run();
  }

  const updated = await c.env.DB.prepare(
    `UPDATE releases SET
      version = ?,
      channel = ?,
      status = ?,
      is_latest = ?,
      changelog_md = ?,
      released_at = ?
     WHERE id = ?
     RETURNING *`
  )
    .bind(
      d.version ?? existing.version,
      d.channel ?? existing.channel,
      d.status ?? existing.status,
      d.is_latest !== undefined ? (d.is_latest ? 1 : 0) : existing.is_latest,
      d.changelog_md ?? existing.changelog_md,
      d.released_at ?? existing.released_at,
      id
    )
    .first<ReleaseRow>();

  return c.json({ release: updated });
});

adminRoutes.delete('/releases/:id', async (c) => {
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) return c.json({ error: 'Release ID không hợp lệ.' }, 400);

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
// R2 EXPLORER MINI & ORPHAN CLEANUP
// =========================================================================
adminRoutes.get('/r2/orphans', async (c) => {
  const [objects, projectKeysRes, releaseKeysRes] = await Promise.all([
    listAllR2Objects(c.env.RELEASES_BUCKET),
    c.env.DB.prepare('SELECT icon_key, cover_key, screenshots_json FROM projects').all<{
      icon_key: string;
      cover_key: string;
      screenshots_json?: string;
    }>(),
    c.env.DB.prepare('SELECT r2_key FROM releases WHERE r2_key != ""').all<{ r2_key: string }>(),
  ]);

  const referenced = new Set<string>();
  for (const p of projectKeysRes.results) {
    if (p.icon_key) referenced.add(p.icon_key);
    if (p.cover_key) referenced.add(p.cover_key);
    for (const sk of parseScreenshots(p.screenshots_json)) {
      referenced.add(sk);
    }
  }
  for (const r of releaseKeysRes.results) {
    if (r.r2_key) referenced.add(r.r2_key);
  }

  const foldersMap = new Map<string, { prefix: string; count: number; totalBytes: number; orphanCount: number }>();
  const items = objects.map((obj) => {
    const isOrphan = !referenced.has(obj.key);
    const slash = obj.key.indexOf('/');
    const prefix = slash > 0 ? obj.key.slice(0, slash + 1) : '(root)';
    const folder = foldersMap.get(prefix) ?? { prefix, count: 0, totalBytes: 0, orphanCount: 0 };
    folder.count += 1;
    folder.totalBytes += obj.size;
    if (isOrphan) folder.orphanCount += 1;
    foldersMap.set(prefix, folder);

    return {
      key: obj.key,
      size: obj.size,
      uploaded: obj.uploaded.toISOString(),
      etag: obj.etag,
      isOrphan,
      prefix,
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
    return c.json({ error: 'JSON không hợp lệ.' }, 400);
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
