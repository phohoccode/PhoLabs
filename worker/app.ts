import { Hono } from 'hono';
import { publicRoutes } from './routes/public';
import { authRoutes } from './routes/auth';
import { userAuthRoutes } from './routes/userAuth';
import { reviewRoutes } from './routes/reviews';
import { feedbackRoutes } from './routes/feedback';
import { adminRoutes } from './routes/admin';
import { ciRoutes } from './routes/ci';
import { logError } from './lib/logger';

export const apiApp = new Hono<{ Bindings: Env }>();

// Security headers + Same-Origin CSRF guard for cookie-based mutating API requests
apiApp.use('/api/*', async (c, next) => {
  const method = c.req.method.toUpperCase();
  if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
    const origin = c.req.header('origin');
    const path = new URL(c.req.url).pathname;
    if (origin && !path.startsWith('/api/ci/')) {
      const expectedOrigin = new URL(c.req.url).origin;
      if (origin !== expectedOrigin) {
        return c.json({ error: 'Cross-site request forbidden' }, 403);
      }
    }
  }
  await next();
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
  const reqPath = new URL(c.req.url).pathname;
  if (!reqPath.startsWith('/api/media/')) {
    c.header('X-Robots-Tag', 'noindex, nofollow');
  }
});

apiApp.route('/api', publicRoutes);
apiApp.route('/api', reviewRoutes);
apiApp.route('/api', feedbackRoutes);
apiApp.route('/api/auth', authRoutes);
apiApp.route('/api/auth', userAuthRoutes);
apiApp.route('/api/admin', adminRoutes);
apiApp.route('/api/ci', ciRoutes);

apiApp.all('/api/*', (c) => c.json({ error: 'API endpoint not found' }, 404));

apiApp.onError((err, c) => {
  logError('unhandled_api_error', err, {
    method: c.req.method,
    path: new URL(c.req.url).pathname,
  });
  return c.json({ error: 'Lỗi máy chủ nội bộ.' }, 500);
});
