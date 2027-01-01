import { getClientKey } from './auth';
import { logError } from './logger';

const BOT_UA_PATTERN =
  /bot\b|crawler|spider|slurp|facebookexternalhit|facebot|telegrambot|discordbot|whatsapp|slackbot|linkedinbot|twitterbot|pinterest|zalo|lighthouse|headlesschrome|phantomjs|uptimerobot|pingdom|ahrefs|semrush|mj12bot|bytespider|gptbot|claudebot|bingpreview/i;

/**
 * Returns false for requests that should still be served/redirected normally
 * but must NOT inflate the public download counter (bots, link previews,
 * browser prefetches, HEAD probes, or non-zero Range resume chunks).
 */
export function shouldCountDownload(request: Request): boolean {
  if (request.method.toUpperCase() !== 'GET') return false;

  const purpose = (
    request.headers.get('sec-purpose') ||
    request.headers.get('purpose') ||
    request.headers.get('x-purpose') ||
    ''
  ).toLowerCase();
  if (purpose.includes('prefetch') || purpose.includes('preview')) {
    return false;
  }

  const range = (request.headers.get('range') || '').trim().toLowerCase();
  if (range && !range.startsWith('bytes=0-')) {
    return false;
  }

  const ua = (request.headers.get('user-agent') || '').trim();
  if (!ua || BOT_UA_PATTERN.test(ua)) {
    return false;
  }

  return true;
}

async function computeVisitorHash(
  clientKey: string,
  userAgent: string,
  releaseId: number,
  bucketDay: string,
  secretSalt: string
): Promise<string> {
  const input = `${clientKey}|${userAgent.slice(0, 200)}|${releaseId}|${bucketDay}|${secretSalt}`;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  const bytes = new Uint8Array(digest);
  let hex = '';
  for (let i = 0; i < 16; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

/**
 * Atomically records at most 1 unique download per (release, visitor, UTC day).
 * Safe under concurrent spam bursts because D1 enforces the composite PRIMARY KEY.
 */
export async function recordUniqueDownload(
  env: Env,
  request: Request,
  releaseId: number
): Promise<boolean> {
  if (!shouldCountDownload(request)) {
    return false;
  }

  const clientKey = getClientKey(request);
  const ua = (request.headers.get('user-agent') || '').trim();
  const bucketDay = new Date().toISOString().slice(0, 10); // YYYY-MM-DD (UTC)
  const secretSalt = env.SESSION_SECRET || 'pholabs-dl-salt';

  try {
    const visitorHash = await computeVisitorHash(clientKey, ua, releaseId, bucketDay, secretSalt);
    const insertRes = await env.DB.prepare(
      `INSERT OR IGNORE INTO download_events (release_id, visitor_hash, bucket_day)
       VALUES (?, ?, ?)`
    )
      .bind(releaseId, visitorHash, bucketDay)
      .run();

    const inserted = (insertRes.meta?.changes ?? 0) > 0;
    if (!inserted) {
      return false;
    }

    await env.DB.prepare('UPDATE releases SET download_count = download_count + 1 WHERE id = ?')
      .bind(releaseId)
      .run();

    // Opportunistic cleanup of events older than 7 days (~5% of new unique downloads)
    if (Math.random() < 0.05) {
      await env.DB.prepare(
        `DELETE FROM download_events WHERE created_at < datetime('now', '-7 days')`
      )
        .run()
        .catch(() => {});
    }

    return true;
  } catch (err) {
    // Graceful fallback if migration 0007 has not been applied yet
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('no such table') && msg.includes('download_events')) {
      await env.DB.prepare('UPDATE releases SET download_count = download_count + 1 WHERE id = ?')
        .bind(releaseId)
        .run()
        .catch((e) => logError('download_counter_fallback_failed', e, { releaseId }));
      return true;
    }
    logError('download_counter_update_failed', err, { releaseId });
    return false;
  }
}
