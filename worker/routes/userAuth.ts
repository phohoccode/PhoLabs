import { Hono } from 'hono';
import { readCookie } from '../lib/auth';
import type { UserRow } from '../lib/db';
import { logError, logInfo } from '../lib/logger';
import {
  buildCookie,
  cookieSecureFlag,
  createOAuthStateCookieValue,
  createUserSessionToken,
  getAuthenticatedUserFromRequest,
  isGoogleOAuthConfigured,
  OAUTH_STATE_COOKIE_NAME,
  OAUTH_STATE_TTL_SECONDS,
  sanitizeRedirectPath,
  USER_SESSION_COOKIE_NAME,
  USER_SESSION_TTL_SECONDS,
  verifyOAuthStateCookieValue,
} from '../lib/userAuth';

export const userAuthRoutes = new Hono<{ Bindings: Env }>();

function appendQuery(path: string, key: string, value: string): string {
  const sep = path.includes('?') ? '&' : '?';
  return `${path}${sep}${encodeURIComponent(key)}=${encodeURIComponent(value)}`;
}

userAuthRoutes.get('/user/me', async (c) => {
  c.header('Cache-Control', 'no-store, private');
  const configured = isGoogleOAuthConfigured(c.env);
  const user = await getAuthenticatedUserFromRequest(c.req.raw, c.env);
  if (!user) {
    return c.json({ authenticated: false, configured });
  }
  return c.json({
    authenticated: true,
    configured,
    user,
  });
});

userAuthRoutes.post('/user/logout', (c) => {
  const secure = cookieSecureFlag(c);
  c.header('Cache-Control', 'no-store, private');
  c.header('Set-Cookie', buildCookie(USER_SESSION_COOKIE_NAME, '', 0, secure));
  return c.json({ ok: true });
});

userAuthRoutes.get('/google', async (c) => {
  const redirect = sanitizeRedirectPath(c.req.query('redirect'));
  if (!isGoogleOAuthConfigured(c.env)) {
    return c.redirect(appendQuery(redirect, 'auth_error', 'google_not_configured'), 302);
  }

  const origin = new URL(c.req.url).origin;
  const redirectUri = `${origin}/api/auth/google/callback`;
  const state = crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '');
  const stateCookie = await createOAuthStateCookieValue(state, redirect, c.env.SESSION_SECRET);

  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', c.env.GOOGLE_CLIENT_ID!.trim());
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', 'openid email profile');
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('prompt', 'select_account');

  const secure = cookieSecureFlag(c);
  c.header('Cache-Control', 'no-store, private');
  c.header('Set-Cookie', buildCookie(OAUTH_STATE_COOKIE_NAME, stateCookie, OAUTH_STATE_TTL_SECONDS, secure));
  return c.redirect(authUrl.toString(), 302);
});

userAuthRoutes.get('/google/callback', async (c) => {
  const secure = cookieSecureFlag(c);
  const clearStateCookie = buildCookie(OAUTH_STATE_COOKIE_NAME, '', 0, secure);
  c.header('Cache-Control', 'no-store, private');

  const errorParam = c.req.query('error');
  const code = c.req.query('code') || '';
  const state = c.req.query('state') || '';

  const stateCookieRaw = readCookie(c.req.header('cookie'), OAUTH_STATE_COOKIE_NAME);
  if (!stateCookieRaw || !c.env.SESSION_SECRET || !isGoogleOAuthConfigured(c.env)) {
    c.header('Set-Cookie', clearStateCookie);
    return c.redirect('/?auth_error=invalid_state', 302);
  }

  const verifiedState = await verifyOAuthStateCookieValue(stateCookieRaw, state, c.env.SESSION_SECRET);
  if (!verifiedState) {
    c.header('Set-Cookie', clearStateCookie);
    return c.redirect('/?auth_error=invalid_state', 302);
  }

  const targetPath = sanitizeRedirectPath(verifiedState.redirect);
  if (errorParam || !code) {
    c.header('Set-Cookie', clearStateCookie);
    return c.redirect(appendQuery(targetPath, 'auth_error', 'cancelled'), 302);
  }

  try {
    const origin = new URL(c.req.url).origin;
    const redirectUri = `${origin}/api/auth/google/callback`;

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: c.env.GOOGLE_CLIENT_ID!.trim(),
        client_secret: c.env.GOOGLE_CLIENT_SECRET!.trim(),
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }).toString(),
    });

    if (!tokenRes.ok) {
      logError('google_token_exchange_failed', new Error(`HTTP ${tokenRes.status}`));
      c.header('Set-Cookie', clearStateCookie);
      return c.redirect(appendQuery(targetPath, 'auth_error', 'token_failed'), 302);
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      c.header('Set-Cookie', clearStateCookie);
      return c.redirect(appendQuery(targetPath, 'auth_error', 'token_failed'), 302);
    }

    const profileRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });

    if (!profileRes.ok) {
      logError('google_userinfo_failed', new Error(`HTTP ${profileRes.status}`));
      c.header('Set-Cookie', clearStateCookie);
      return c.redirect(appendQuery(targetPath, 'auth_error', 'profile_failed'), 302);
    }

    const profile = (await profileRes.json()) as {
      sub?: string;
      email?: string;
      name?: string;
      picture?: string;
    };

    if (!profile.sub) {
      c.header('Set-Cookie', clearStateCookie);
      return c.redirect(appendQuery(targetPath, 'auth_error', 'profile_failed'), 302);
    }

    const displayName = (profile.name || profile.email?.split('@')[0] || 'Người dùng PhoLabs').slice(0, 80);
    const email = (profile.email || '').slice(0, 160);
    const avatarUrl = (profile.picture || '').slice(0, 500);

    const userRow = await c.env.DB.prepare(
      `INSERT INTO users (google_sub, email, name, avatar_url, updated_at)
       VALUES (?, ?, ?, ?, datetime('now'))
       ON CONFLICT(google_sub) DO UPDATE SET
         email = excluded.email,
         name = excluded.name,
         avatar_url = excluded.avatar_url,
         updated_at = datetime('now')
       RETURNING *`
    )
      .bind(profile.sub, email, displayName, avatarUrl)
      .first<UserRow>();

    if (!userRow) {
      c.header('Set-Cookie', clearStateCookie);
      return c.redirect(appendQuery(targetPath, 'auth_error', 'db_failed'), 302);
    }

    const sessionToken = await createUserSessionToken(userRow.id, c.env.SESSION_SECRET);
    const sessionCookie = buildCookie(
      USER_SESSION_COOKIE_NAME,
      sessionToken,
      USER_SESSION_TTL_SECONDS,
      secure
    );
    logInfo('google_user_login_success', { uid: userRow.id });

    // Set session cookie first, then clear short-lived OAuth state cookie
    c.header('Set-Cookie', sessionCookie, { append: true });
    c.header('Set-Cookie', clearStateCookie, { append: true });
    return c.redirect(targetPath, 302);
  } catch (err) {
    logError('google_oauth_callback_exception', err);
    c.header('Set-Cookie', clearStateCookie);
    return c.redirect(appendQuery(targetPath, 'auth_error', 'oauth_error'), 302);
  }
});
