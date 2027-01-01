import { Hono } from 'hono';
import { getClientKey } from '../lib/auth';
import { getOptionalUser } from '../lib/userAuth';
import { createFeedbackSchema } from '../lib/validation';
import { logInfo } from '../lib/logger';

export const feedbackRoutes = new Hono<{ Bindings: Env }>();

const MAX_FEEDBACK_PER_WINDOW = 5;

feedbackRoutes.post('/projects/:slug/feedback', async (c) => {
  const slug = c.req.param('slug').trim().toLowerCase();
  const project = await c.env.DB.prepare(
    `SELECT id, name FROM projects WHERE slug = ? AND is_visible = 1 AND status != 'draft'`
  )
    .bind(slug)
    .first<{ id: number; name: string }>();

  if (!project) {
    return c.json({ error: 'Không tìm thấy ứng dụng.' }, 404);
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, 400);
  }

  const parsed = createFeedbackSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { error: parsed.error.issues[0]?.message ?? 'Vui lòng kiểm tra lại thông tin góp ý.' },
      400
    );
  }

  const clientKey = getClientKey(c.req.raw);
  const recentRow = await c.env.DB.prepare(
    `SELECT COUNT(*) AS cnt
     FROM feedback_items
     WHERE client_key = ? AND created_at >= datetime('now', '-15 minutes')`
  )
    .bind(clientKey)
    .first<{ cnt: number }>();

  if ((recentRow?.cnt ?? 0) >= MAX_FEEDBACK_PER_WINDOW) {
    return c.json(
      { error: 'Bạn đã gửi quá nhiều góp ý liên tiếp. Vui lòng thử lại sau ít phút.' },
      429
    );
  }

  const d = parsed.data;
  const sessionUser = await getOptionalUser(c);
  let userId: number | null = null;
  let senderName = d.sender_name;
  let senderEmail = d.sender_email;

  if (sessionUser) {
    const dbUser = await c.env.DB.prepare('SELECT id, name, email FROM users WHERE id = ?')
      .bind(sessionUser.uid)
      .first<{ id: number; name: string; email: string }>();
    if (dbUser) {
      userId = dbUser.id;
      if (!senderName) senderName = dbUser.name;
      if (!senderEmail) senderEmail = dbUser.email;
    }
  }

  const inserted = await c.env.DB.prepare(
    `INSERT INTO feedback_items (
       project_id, user_id, category, sender_name, sender_email, message, status, client_key
     ) VALUES (?, ?, ?, ?, ?, ?, 'new', ?)
     RETURNING id`
  )
    .bind(
      project.id,
      userId,
      d.category,
      senderName.slice(0, 80),
      senderEmail.slice(0, 160),
      d.message,
      clientKey
    )
    .first<{ id: number }>();

  logInfo('feedback_submitted', {
    id: inserted?.id,
    projectId: project.id,
    category: d.category,
    authenticated: Boolean(userId),
  });

  return c.json({ ok: true, id: inserted?.id ?? 0 }, 201);
});
