import { Hono } from 'hono';
import type { ReviewWithUserRow } from '../lib/db';
import { getOptionalUser } from '../lib/userAuth';
import { createReviewSchema, REVIEW_DEVICES, voteReviewSchema } from '../lib/validation';

export const reviewRoutes = new Hono<{ Bindings: Env }>();

async function buildProjectReviewsPayload(
  db: D1Database,
  projectId: number,
  currentUserId: number | null,
  deviceFilter?: string
) {
  const validDevice =
    deviceFilter && (REVIEW_DEVICES as readonly string[]).includes(deviceFilter) ? deviceFilter : null;

  const [distRes, reviewsRes, votesRes] = await Promise.all([
    validDevice
      ? db
          .prepare(
            `SELECT rating, COUNT(*) AS cnt
             FROM reviews
             WHERE project_id = ? AND device_type = ?
             GROUP BY rating`
          )
          .bind(projectId, validDevice)
          .all<{ rating: number; cnt: number }>()
      : db
          .prepare(
            `SELECT rating, COUNT(*) AS cnt
             FROM reviews
             WHERE project_id = ?
             GROUP BY rating`
          )
          .bind(projectId)
          .all<{ rating: number; cnt: number }>(),
    validDevice
      ? db
          .prepare(
            `SELECT r.*, u.name AS user_name, u.avatar_url AS user_avatar
             FROM reviews r
             INNER JOIN users u ON u.id = r.user_id
             WHERE r.project_id = ? AND r.device_type = ?
             ORDER BY r.helpful_count DESC, r.created_at DESC
             LIMIT 100`
          )
          .bind(projectId, validDevice)
          .all<ReviewWithUserRow>()
      : db
          .prepare(
            `SELECT r.*, u.name AS user_name, u.avatar_url AS user_avatar
             FROM reviews r
             INNER JOIN users u ON u.id = r.user_id
             WHERE r.project_id = ?
             ORDER BY r.helpful_count DESC, r.created_at DESC
             LIMIT 100`
          )
          .bind(projectId)
          .all<ReviewWithUserRow>(),
    currentUserId
      ? db
          .prepare(
            `SELECT rv.review_id, rv.is_helpful
             FROM review_votes rv
             INNER JOIN reviews r ON r.id = rv.review_id
             WHERE r.project_id = ? AND rv.user_id = ?`
          )
          .bind(projectId, currentUserId)
          .all<{ review_id: number; is_helpful: number }>()
      : Promise.resolve({ results: [] as { review_id: number; is_helpful: number }[] }),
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

  const voteMap = new Map<number, 'yes' | 'no'>();
  for (const v of votesRes.results) {
    voteMap.set(v.review_id, v.is_helpful === 1 ? 'yes' : 'no');
  }

  const reviews = reviewsRes.results.map((r) => ({
    id: r.id,
    project_id: r.project_id,
    user_id: r.user_id,
    user_name: r.user_name,
    user_avatar: r.user_avatar,
    rating: r.rating,
    device_type: r.device_type,
    comment: r.comment,
    helpful_count: r.helpful_count,
    user_vote: voteMap.get(r.id) ?? null,
    is_owner: currentUserId !== null && r.user_id === currentUserId,
    created_at: r.created_at,
    updated_at: r.updated_at,
  }));

  let myReview = reviews.find((r) => r.is_owner) ?? null;
  if (!myReview && currentUserId && validDevice) {
    const own = await db
      .prepare(
        `SELECT r.*, u.name AS user_name, u.avatar_url AS user_avatar
         FROM reviews r
         INNER JOIN users u ON u.id = r.user_id
         WHERE r.project_id = ? AND r.user_id = ?`
      )
      .bind(projectId, currentUserId)
      .first<ReviewWithUserRow>();
    if (own) {
      myReview = {
        id: own.id,
        project_id: own.project_id,
        user_id: own.user_id,
        user_name: own.user_name,
        user_avatar: own.user_avatar,
        rating: own.rating,
        device_type: own.device_type,
        comment: own.comment,
        helpful_count: own.helpful_count,
        user_vote: voteMap.get(own.id) ?? null,
        is_owner: true,
        created_at: own.created_at,
        updated_at: own.updated_at,
      };
    }
  }

  return {
    summary: { average, total, distribution },
    reviews,
    myReview,
  };
}

reviewRoutes.get('/projects/:slug/reviews', async (c) => {
  const slug = c.req.param('slug').trim().toLowerCase();
  const device = c.req.query('device')?.trim().toLowerCase();

  const project = await c.env.DB.prepare(
    `SELECT id FROM projects WHERE slug = ? AND is_visible = 1 AND status != 'draft'`
  )
    .bind(slug)
    .first<{ id: number }>();

  if (!project) {
    return c.json({ error: 'Không tìm thấy ứng dụng.' }, 404);
  }

  const user = await getOptionalUser(c);
  try {
    const payload = await buildProjectReviewsPayload(c.env.DB, project.id, user?.uid ?? null, device);
    return c.json(payload);
  } catch {
    return c.json({
      summary: { average: 0, total: 0, distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } },
      reviews: [],
      myReview: null,
    });
  }
});

reviewRoutes.post('/projects/:slug/reviews', async (c) => {
  const user = await getOptionalUser(c);
  if (!user) {
    return c.json({ error: 'Vui lòng đăng nhập bằng Google để gửi đánh giá.' }, 401);
  }

  const slug = c.req.param('slug').trim().toLowerCase();
  const project = await c.env.DB.prepare(
    `SELECT id FROM projects WHERE slug = ? AND is_visible = 1 AND status != 'draft'`
  )
    .bind(slug)
    .first<{ id: number }>();

  if (!project) {
    return c.json({ error: 'Không tìm thấy ứng dụng.' }, 404);
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, 400);
  }

  const parsed = createReviewSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? 'Dữ liệu đánh giá không hợp lệ.' }, 400);
  }
  const d = parsed.data;

  await c.env.DB.prepare(
    `INSERT INTO reviews (project_id, user_id, rating, device_type, comment, updated_at)
     VALUES (?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(project_id, user_id) DO UPDATE SET
       rating = excluded.rating,
       device_type = excluded.device_type,
       comment = excluded.comment,
       updated_at = datetime('now')`
  )
    .bind(project.id, user.uid, d.rating, d.device_type, d.comment)
    .run();

  const payload = await buildProjectReviewsPayload(c.env.DB, project.id, user.uid);
  return c.json(payload, 201);
});

reviewRoutes.delete('/projects/:slug/reviews/me', async (c) => {
  const user = await getOptionalUser(c);
  if (!user) {
    return c.json({ error: 'Vui lòng đăng nhập để xóa đánh giá.' }, 401);
  }

  const slug = c.req.param('slug').trim().toLowerCase();
  const project = await c.env.DB.prepare('SELECT id FROM projects WHERE slug = ?')
    .bind(slug)
    .first<{ id: number }>();
  if (!project) {
    return c.json({ error: 'Không tìm thấy ứng dụng.' }, 404);
  }

  await c.env.DB.prepare('DELETE FROM reviews WHERE project_id = ? AND user_id = ?')
    .bind(project.id, user.uid)
    .run();

  const payload = await buildProjectReviewsPayload(c.env.DB, project.id, user.uid);
  return c.json(payload);
});

reviewRoutes.post('/reviews/:reviewId/vote', async (c) => {
  const user = await getOptionalUser(c);
  if (!user) {
    return c.json({ error: 'Vui lòng đăng nhập bằng Google để bình chọn đánh giá.' }, 401);
  }

  const reviewId = Number(c.req.param('reviewId'));
  if (!Number.isInteger(reviewId) || reviewId <= 0) {
    return c.json({ error: 'Mã đánh giá không hợp lệ.' }, 400);
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Dữ liệu không hợp lệ.' }, 400);
  }

  const parsed = voteReviewSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Dữ liệu bình chọn không hợp lệ.' }, 400);
  }

  const review = await c.env.DB.prepare('SELECT id FROM reviews WHERE id = ?')
    .bind(reviewId)
    .first<{ id: number }>();
  if (!review) {
    return c.json({ error: 'Không tìm thấy bài đánh giá.' }, 404);
  }

  const desired = parsed.data.helpful ? 1 : 0;
  const existing = await c.env.DB.prepare(
    'SELECT is_helpful FROM review_votes WHERE review_id = ? AND user_id = ?'
  )
    .bind(reviewId, user.uid)
    .first<{ is_helpful: number }>();

  let nextVote: 'yes' | 'no' | null = parsed.data.helpful ? 'yes' : 'no';
  if (existing && existing.is_helpful === desired) {
    // Clicking same button toggles vote off
    await c.env.DB.prepare('DELETE FROM review_votes WHERE review_id = ? AND user_id = ?')
      .bind(reviewId, user.uid)
      .run();
    nextVote = null;
  } else {
    await c.env.DB.prepare(
      `INSERT INTO review_votes (review_id, user_id, is_helpful)
       VALUES (?, ?, ?)
       ON CONFLICT(review_id, user_id) DO UPDATE SET is_helpful = excluded.is_helpful`
    )
      .bind(reviewId, user.uid, desired)
      .run();
  }

  const countRow = await c.env.DB.prepare(
    'SELECT COUNT(*) AS cnt FROM review_votes WHERE review_id = ? AND is_helpful = 1'
  )
    .bind(reviewId)
    .first<{ cnt: number }>();

  const helpfulCount = countRow?.cnt ?? 0;
  await c.env.DB.prepare('UPDATE reviews SET helpful_count = ? WHERE id = ?')
    .bind(helpfulCount, reviewId)
    .run();

  return c.json({ reviewId, helpful_count: helpfulCount, user_vote: nextVote });
});
