import type { Context } from 'hono';
import { isHttpsRequest, readCookie, timingSafeStringEqual } from './auth';
import type { UserRow } from './db';

export const USER_SESSION_COOKIE_NAME = 'pholabs_user_session';
export const OAUTH_STATE_COOKIE_NAME = 'pholabs_oauth_state';
export const USER_SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
export const OAUTH_STATE_TTL_SECONDS = 60 * 10; // 10 minutes

export interface UserSessionPayload {
  kind: 'user';
  uid: number;
  iat: number;
  exp: number;
}

export interface AuthenticatedPublicUser {
  id: number;
  name: string;
  email: string;
  avatar_url: string;
}

export interface OAuthStatePayload {
  state: string;
  redirect: string;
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

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(`pholabs-user:${secret}`),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

async function signPayload(obj: unknown, secret: string): Promise<string> {
  const encoded = toBase64Url(new TextEncoder().encode(JSON.stringify(obj)));
  const key = await importHmacKey(secret);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(encoded));
  return `${encoded}.${toBase64Url(new Uint8Array(sig))}`;
}

async function verifySignedPayload<T>(token: string, secret: string): Promise<T | null> {
  if (!secret || !token) return null;
  const dot = token.indexOf('.');
  if (dot <= 0) return null;
  const encoded = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!encoded || !sig || sig.includes('.')) return null;

  const sigBytes = fromBase64Url(sig);
  if (!sigBytes) return null;

  const key = await importHmacKey(secret);
  const ok = await crypto.subtle.verify('HMAC', key, sigBytes as BufferSource, new TextEncoder().encode(encoded));
  if (!ok) return null;

  const payloadBytes = fromBase64Url(encoded);
  if (!payloadBytes) return null;

  try {
    return JSON.parse(new TextDecoder().decode(payloadBytes)) as T;
  } catch {
    return null;
  }
}

export async function createUserSessionToken(userId: number, secret: string): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const payload: UserSessionPayload = {
    kind: 'user',
    uid: Number(userId),
    iat: now,
    exp: now + USER_SESSION_TTL_SECONDS,
  };
  return signPayload(payload, secret);
}

export async function verifyUserSessionToken(token: string, secret: string): Promise<UserSessionPayload | null> {
  const parsed = await verifySignedPayload<UserSessionPayload>(token, secret);
  if (!parsed || parsed.kind !== 'user') return null;
  const uid = Number(parsed.uid);
  if (!Number.isInteger(uid) || uid <= 0) return null;
  const now = Math.floor(Date.now() / 1000);
  if (typeof parsed.exp !== 'number' || parsed.exp <= now) return null;
  return { ...parsed, uid };
}

export async function createOAuthStateCookieValue(
  state: string,
  redirect: string,
  secret: string
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  return signPayload({ state, redirect, exp: now + OAUTH_STATE_TTL_SECONDS } satisfies OAuthStatePayload, secret);
}

export async function verifyOAuthStateCookieValue(
  token: string,
  expectedState: string,
  secret: string
): Promise<OAuthStatePayload | null> {
  const parsed = await verifySignedPayload<OAuthStatePayload>(token, secret);
  if (!parsed || !parsed.state) return null;
  const now = Math.floor(Date.now() / 1000);
  if (typeof parsed.exp !== 'number' || parsed.exp <= now) return null;
  const matches = await timingSafeStringEqual(parsed.state, expectedState);
  if (!matches) return null;
  return parsed;
}

export function buildCookie(name: string, value: string, maxAge: number, isSecure: boolean): string {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'HttpOnly',
    'SameSite=Lax',
    'Path=/',
    `Max-Age=${maxAge}`,
  ];
  if (isSecure) parts.push('Secure');
  return parts.join('; ');
}

export function sanitizeRedirectPath(raw: string | undefined): string {
  if (!raw) return '/';
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return '/';
  }
  return trimmed;
}

export async function getOptionalUser(c: Context<{ Bindings: Env }>): Promise<UserSessionPayload | null> {
  const token = readCookie(c.req.header('cookie'), USER_SESSION_COOKIE_NAME);
  if (!token || !c.env.SESSION_SECRET) return null;
  return verifyUserSessionToken(token, c.env.SESSION_SECRET);
}

export async function getAuthenticatedUserFromRequest(
  req: Request,
  env: Env
): Promise<AuthenticatedPublicUser | null> {
  const token = readCookie(req.headers.get('cookie') ?? undefined, USER_SESSION_COOKIE_NAME);
  if (!token || !env.SESSION_SECRET) return null;
  const session = await verifyUserSessionToken(token, env.SESSION_SECRET);
  if (!session) return null;

  try {
    const row = await env.DB.prepare('SELECT id, name, email, avatar_url FROM users WHERE id = ?')
      .bind(session.uid)
      .first<Pick<UserRow, 'id' | 'name' | 'email' | 'avatar_url'>>();
    if (!row) return null;
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      avatar_url: row.avatar_url,
    };
  } catch {
    return null;
  }
}

export function isGoogleOAuthConfigured(env: Env): boolean {
  return Boolean(env.GOOGLE_CLIENT_ID?.trim() && env.GOOGLE_CLIENT_SECRET?.trim() && env.SESSION_SECRET?.trim());
}

export function cookieSecureFlag(c: Context<{ Bindings: Env }>): boolean {
  return isHttpsRequest(c.req.raw);
}
