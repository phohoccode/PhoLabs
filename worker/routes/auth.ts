import { Hono } from 'hono';
import {
  buildClearSessionCookie,
  buildSessionCookie,
  checkLoginRateLimit,
  clearLoginFailures,
  createSessionToken,
  getClientKey,
  isHttpsRequest,
  readCookie,
  recordLoginFailure,
  SESSION_COOKIE_NAME,
  verifyAdminCredentials,
  verifySessionToken,
} from '../lib/auth';
import { loginSchema } from '../lib/validation';
import { logInfo } from '../lib/logger';

export const authRoutes = new Hono<{ Bindings: Env }>();

authRoutes.get('/me', async (c) => {
  const token = readCookie(c.req.header('cookie'), SESSION_COOKIE_NAME);
  if (!token || !c.env.SESSION_SECRET) {
    return c.json({ authenticated: false });
  }
  const session = await verifySessionToken(token, c.env.SESSION_SECRET);
  if (!session) {
    return c.json({ authenticated: false });
  }
  return c.json({
    authenticated: true,
    username: session.sub,
    expiresAt: session.exp * 1000,
  });
});

authRoutes.post('/login', async (c) => {
  if (!c.env.SESSION_SECRET || !c.env.ADMIN_USERNAME || (!c.env.ADMIN_PASSWORD && !c.env.ADMIN_PASSWORD_HASH)) {
    return c.json(
      { error: 'Máy chủ chưa cấu hình ADMIN_USERNAME / ADMIN_PASSWORD / SESSION_SECRET.' },
      503
    );
  }

  const clientKey = getClientKey(c.req.raw);
  const rate = await checkLoginRateLimit(c.env.DB, clientKey);
  if (!rate.allowed) {
    c.header('Retry-After', String(rate.retryAfterSeconds));
    return c.json(
      { error: `Quá nhiều lần thử sai. Vui lòng thử lại sau ${Math.ceil(rate.retryAfterSeconds / 60)} phút.` },
      429
    );
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Dữ liệu đăng nhập không hợp lệ.' }, 400);
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? 'Thiếu thông tin đăng nhập.' }, 400);
  }

  const ok = await verifyAdminCredentials(c.env, parsed.data.username, parsed.data.password);
  if (!ok) {
    await recordLoginFailure(c.env.DB, clientKey);
    logInfo('admin_login_failed', { username: parsed.data.username, clientKey });
    return c.json({ error: 'Sai tên đăng nhập hoặc mật khẩu.' }, 401);
  }

  await clearLoginFailures(c.env.DB, clientKey);
  const token = await createSessionToken(parsed.data.username, c.env.SESSION_SECRET);
  const secure = isHttpsRequest(c.req.raw);

  c.header('Set-Cookie', buildSessionCookie(token, secure));
  logInfo('admin_login_success', { username: parsed.data.username });
  return c.json({ authenticated: true, username: parsed.data.username });
});

authRoutes.post('/logout', async (c) => {
  const secure = isHttpsRequest(c.req.raw);
  c.header('Set-Cookie', buildClearSessionCookie(secure));
  return c.json({ ok: true });
});
