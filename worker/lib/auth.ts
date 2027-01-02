import { timingSafeEqual } from 'node:crypto';
import type { Context, Next } from 'hono';

export const SESSION_COOKIE_NAME = 'phohoccode_session';
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days (with sliding refresh)

const MAX_FAILED_ATTEMPTS = 8;
const RATE_WINDOW_SECONDS = 15 * 60; // 15 minutes
const LOCKOUT_SECONDS = 15 * 60; // 15 minutes

export interface SessionPayload {
  sub: string;
  iat: number;
  exp: number;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(input: string): Uint8Array | null {
  try {
    const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (input.length % 4)) % 4);
    const binary = atob(padded);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  } catch {
    return null;
  }
}

function hexToBytes(hex: string): Uint8Array | null {
  if (hex.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(hex)) return null;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export async function timingSafeStringEqual(a: string, b: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(a)),
    crypto.subtle.digest('SHA-256', encoder.encode(b)),
  ]);
  return timingSafeEqual(new Uint8Array(hashA), new Uint8Array(hashB));
}

/**
 * Supports:
 * 1) env.ADMIN_PASSWORD_HASH in format: pbkdf2_sha256$<iterations>$<hex-salt>$<hex-hash>
 * 2) env.ADMIN_PASSWORD plaintext secret (constant-time SHA-256 comparison)
 */
export async function verifyAdminCredentials(
  env: Env,
  username: string,
  password: string
): Promise<boolean> {
  const expectedUser = env.ADMIN_USERNAME?.trim();
  if (!expectedUser) return false;

  const userOk = await timingSafeStringEqual(username, expectedUser);

  let passOk = false;
  const hashSpec = env.ADMIN_PASSWORD_HASH?.trim();
  if (hashSpec) {
    passOk = await verifyPbkdf2Hash(password, hashSpec);
  } else if (env.ADMIN_PASSWORD) {
    passOk = await timingSafeStringEqual(password, env.ADMIN_PASSWORD);
  }

  return userOk && passOk;
}

async function verifyPbkdf2Hash(password: string, spec: string): Promise<boolean> {
  const parts = spec.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2_sha256') return false;
  const iterations = Number(parts[1]);
  const salt = hexToBytes(parts[2]);
  const expectedKey = hexToBytes(parts[3]);
  if (!Number.isInteger(iterations) || iterations < 10000 || iterations > 100000 || !salt || !expectedKey) {
    return false;
  }

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    expectedKey.length * 8
  );

  const derivedBytes = new Uint8Array(derived);
  if (derivedBytes.byteLength !== expectedKey.byteLength) return false;
  return timingSafeEqual(derivedBytes, expectedKey);
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function createSessionToken(username: string, secret: string): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    sub: username,
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
  };
  const encodedPayload = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const key = await importHmacKey(secret);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(encodedPayload));
  const encodedSig = toBase64Url(new Uint8Array(sig));
  return `${encodedPayload}.${encodedSig}`;
}

export async function verifySessionToken(token: string, secret: string): Promise<SessionPayload | null> {
  if (!secret) return null;
  const dot = token.indexOf('.');
  if (dot <= 0) return null;
  const encodedPayload = token.slice(0, dot);
  const encodedSig = token.slice(dot + 1);
  if (!encodedPayload || !encodedSig || encodedSig.includes('.')) return null;

  const sigBytes = fromBase64Url(encodedSig);
  if (!sigBytes) return null;

  const key = await importHmacKey(secret);
  const valid = await crypto.subtle.verify(
    'HMAC',
    key,
    sigBytes as BufferSource,
    new TextEncoder().encode(encodedPayload)
  );
  if (!valid) return null;

  const payloadBytes = fromBase64Url(encodedPayload);
  if (!payloadBytes) return null;

  try {
    const parsed = JSON.parse(new TextDecoder().decode(payloadBytes)) as SessionPayload;
    const now = Math.floor(Date.now() / 1000);
    if (!parsed.sub || typeof parsed.exp !== 'number' || parsed.exp <= now) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function readCookie(cookieHeader: string | undefined, name: string): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const eq = pair.indexOf('=');
    if (eq === -1) continue;
    const k = pair.slice(0, eq).trim();
    if (k === name) {
      return decodeURIComponent(pair.slice(eq + 1).trim());
    }
  }
  return null;
}

export function buildSessionCookie(token: string, isSecure: boolean): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'SameSite=Lax',
    'Path=/',
    `Max-Age=${SESSION_TTL_SECONDS}`,
  ];
  if (isSecure) parts.push('Secure');
  return parts.join('; ');
}

export function buildClearSessionCookie(isSecure: boolean): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'HttpOnly',
    'SameSite=Lax',
    'Path=/',
    'Max-Age=0',
  ];
  if (isSecure) parts.push('Secure');
  return parts.join('; ');
}

export function isHttpsRequest(req: Request): boolean {
  const proto = req.headers.get('x-forwarded-proto');
  if (proto) return proto.split(',')[0].trim() === 'https';
  return new URL(req.url).protocol === 'https:';
}

export function getClientKey(req: Request): string {
  const ip =
    req.headers.get('cf-connecting-ip') ||
    req.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
    'local';
  return `login:${ip}`;
}

export async function checkLoginRateLimit(
  db: D1Database,
  clientKey: string
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const now = Math.floor(Date.now() / 1000);
  const row = await db
    .prepare('SELECT failed_count, first_failed_at, blocked_until FROM login_rate_limits WHERE client_key = ?')
    .bind(clientKey)
    .first<{ failed_count: number; first_failed_at: number; blocked_until: number }>();

  if (!row) return { allowed: true, retryAfterSeconds: 0 };
  if (row.blocked_until > now) {
    return { allowed: false, retryAfterSeconds: row.blocked_until - now };
  }
  return { allowed: true, retryAfterSeconds: 0 };
}

export async function recordLoginFailure(db: D1Database, clientKey: string): Promise<void> {
  const now = Math.floor(Date.now() / 1000);
  const row = await db
    .prepare('SELECT failed_count, first_failed_at FROM login_rate_limits WHERE client_key = ?')
    .bind(clientKey)
    .first<{ failed_count: number; first_failed_at: number }>();

  if (!row || now - row.first_failed_at > RATE_WINDOW_SECONDS) {
    await db
      .prepare(
        `INSERT INTO login_rate_limits (client_key, failed_count, first_failed_at, blocked_until)
         VALUES (?, 1, ?, 0)
         ON CONFLICT(client_key) DO UPDATE SET failed_count = 1, first_failed_at = excluded.first_failed_at, blocked_until = 0`
      )
      .bind(clientKey, now)
      .run();
    return;
  }

  const nextCount = row.failed_count + 1;
  const blockedUntil = nextCount >= MAX_FAILED_ATTEMPTS ? now + LOCKOUT_SECONDS : 0;
  await db
    .prepare('UPDATE login_rate_limits SET failed_count = ?, blocked_until = ? WHERE client_key = ?')
    .bind(nextCount, blockedUntil, clientKey)
    .run();
}

export async function clearLoginFailures(db: D1Database, clientKey: string): Promise<void> {
  await db.prepare('DELETE FROM login_rate_limits WHERE client_key = ?').bind(clientKey).run();
}

export async function requireAdmin(
  c: Context<{ Bindings: Env; Variables: { adminUser: string } }>,
  next: Next
) {
  const token = readCookie(c.req.header('cookie'), SESSION_COOKIE_NAME);
  if (!token || !c.env.SESSION_SECRET) {
    return c.json({ error: 'Phiên đăng nhập quản trị đã hết hạn. Vui lòng đăng nhập lại.' }, 401);
  }
  const session = await verifySessionToken(token, c.env.SESSION_SECRET);
  if (!session) {
    return c.json({ error: 'Phiên đăng nhập quản trị đã hết hạn. Vui lòng đăng nhập lại.' }, 401);
  }
  c.set('adminUser', session.sub);

  // Sliding session renewal: automatically extend cookie when less than half TTL remains
  const now = Math.floor(Date.now() / 1000);
  if (session.exp - now < SESSION_TTL_SECONDS / 2) {
    const refreshed = await createSessionToken(session.sub, c.env.SESSION_SECRET);
    c.header('Set-Cookie', buildSessionCookie(refreshed, isHttpsRequest(c.req.raw)), {
      append: true,
    });
  }

  await next();
}

export async function requireCiToken(c: Context<{ Bindings: Env }>, next: Next) {
  const expected = c.env.CI_TOKEN?.trim();
  if (!expected) {
    return c.json({ error: 'CI endpoint is not configured' }, 503);
  }
  const auth = c.req.header('authorization') || '';
  if (!auth.startsWith('Bearer ')) {
    return c.json({ error: 'Missing Bearer token' }, 401);
  }
  const provided = auth.slice(7).trim();
  const ok = await timingSafeStringEqual(provided, expected);
  if (!ok) {
    return c.json({ error: 'Invalid CI token' }, 401);
  }
  await next();
}
