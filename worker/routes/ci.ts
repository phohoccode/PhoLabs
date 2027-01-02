import { Hono } from 'hono';
import { requireCiToken } from '../lib/auth';
import { type ReleaseRow, sha256Hex } from '../lib/db';
import {
  buildSafeReleaseKey,
  MAX_DIRECT_RELEASE_BYTES,
  RELEASE_CHANNELS,
  sanitizeFileName,
} from '../lib/validation';
import { logInfo } from '../lib/logger';

export const ciRoutes = new Hono<{ Bindings: Env }>();

ciRoutes.use('*', requireCiToken);

ciRoutes.post('/releases', async (c) => {
  const form = await c.req.formData();
  const projectSlug = String(form.get('project_slug') || '').trim().toLowerCase();
  const version = String(form.get('version') || '').trim();
  const channel = String(form.get('channel') || 'stable').trim();
  const changelogMd = String(form.get('changelog_md') || '').trim();
  const isLatest = String(form.get('is_latest') ?? 'true') === 'true';
  let sha256 = String(form.get('sha256') || '').trim().toLowerCase();
  const file = form.get('file');

  if (!projectSlug || !version) {
    return c.json({ error: 'Thiếu project_slug hoặc version.' }, 400);
  }
  if (!(RELEASE_CHANNELS as readonly string[]).includes(channel)) {
    return c.json({ error: 'Channel không hợp lệ.' }, 400);
  }
  if (!(file instanceof File) || file.size <= 0) {
    return c.json({ error: 'Thiếu tệp artifact.' }, 400);
  }
  if (file.size > MAX_DIRECT_RELEASE_BYTES) {
    return c.json({ error: 'Tệp vượt quá giới hạn 95 MB.' }, 413);
  }

  const project = await c.env.DB.prepare('SELECT id, slug FROM projects WHERE slug = ?')
    .bind(projectSlug)
    .first<{ id: number; slug: string }>();
  if (!project) {
    return c.json({ error: `Không tìm thấy dự án với slug "${projectSlug}".` }, 404);
  }

  const safeFileName = sanitizeFileName(file.name);
  const r2Key = buildSafeReleaseKey(project.slug, safeFileName);

  if (/^[0-9a-f]{64}$/.test(sha256)) {
    const body =
      file.size <= 15 * 1024 * 1024 || typeof FixedLengthStream !== 'function'
        ? await file.arrayBuffer()
        : (() => {
            const { readable, writable } = new FixedLengthStream(file.size);
            void file.stream().pipeTo(writable);
            return readable;
          })();
    await c.env.RELEASES_BUCKET.put(r2Key, body, {
      httpMetadata: {
        contentType: file.type || 'application/octet-stream',
        contentDisposition: `attachment; filename="${safeFileName}"`,
      },
      customMetadata: { projectSlug: project.slug, version, sha256, source: 'ci' },
    });
  } else {
    const buf = await file.arrayBuffer();
    sha256 = await sha256Hex(buf);
    await c.env.RELEASES_BUCKET.put(r2Key, buf, {
      httpMetadata: {
        contentType: file.type || 'application/octet-stream',
        contentDisposition: `attachment; filename="${safeFileName}"`,
      },
      customMetadata: { projectSlug: project.slug, version, sha256, source: 'ci' },
    });
  }

  if (isLatest) {
    await c.env.DB.prepare('UPDATE releases SET is_latest = 0 WHERE project_id = ?').bind(project.id).run();
  }

  const inserted = await c.env.DB.prepare(
    `INSERT INTO releases (
      project_id, version, channel, status, is_latest, r2_key, file_name,
      file_size_bytes, sha256, changelog_md, released_at
    ) VALUES (?, ?, ?, 'live', ?, ?, ?, ?, ?, ?, datetime('now'))
    RETURNING *`
  )
    .bind(
      project.id,
      version,
      channel,
      isLatest ? 1 : 0,
      r2Key,
      safeFileName,
      file.size,
      sha256,
      changelogMd
    )
    .first<ReleaseRow>();

  await c.env.DB.prepare(
    `UPDATE projects SET status = 'live', updated_at = datetime('now') WHERE id = ? AND status = 'plan'`
  )
    .bind(project.id)
    .run();

  logInfo('ci_release_published', {
    projectSlug: project.slug,
    version,
    r2Key,
    size: file.size,
  });

  return c.json({ release: inserted }, 201);
});
