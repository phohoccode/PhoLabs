import type { APIRoute } from 'astro';
import { parseScreenshots } from '../../worker/lib/db';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toIso(raw?: string | null): string | null {
  if (!raw) return null;
  const normalized = raw.includes('T') ? raw : raw.replace(' ', 'T') + 'Z';
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export const GET: APIRoute = async ({ site, request, locals }) => {
  const origin = site?.origin || new URL(request.url).origin;
  const db = locals.runtime.env.DB;

  const { results } = await db
    .prepare(
      `SELECT slug, name, icon_key, cover_key, screenshots_json, updated_at
       FROM projects
       WHERE is_visible = 1 AND status != 'draft'
       ORDER BY sort_order ASC, id ASC`
    )
    .all<{
      slug: string;
      name: string;
      icon_key: string;
      cover_key: string;
      screenshots_json?: string;
      updated_at: string;
    }>();

  let latestHomeDate: string | null = null;
  for (const row of results) {
    const iso = toIso(row.updated_at);
    if (iso && (!latestHomeDate || iso > latestHomeDate)) {
      latestHomeDate = iso;
    }
  }
  const fallbackIso = latestHomeDate || new Date().toISOString();

  const urls: string[] = [
    `  <url>
    <loc>${escapeXml(origin)}/</loc>
    <lastmod>${fallbackIso}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>`,
  ];

  for (const row of results) {
    const lastmod = toIso(row.updated_at) || fallbackIso;
    const imageKeys = new Set<string>();
    if (row.cover_key) imageKeys.add(row.cover_key);
    for (const sk of parseScreenshots(row.screenshots_json)) {
      imageKeys.add(sk);
    }
    if (row.icon_key) imageKeys.add(row.icon_key);

    const imageXml = Array.from(imageKeys)
      .slice(0, 6)
      .map(
        (key) => `    <image:image>
      <image:loc>${escapeXml(`${origin}/api/media/${key}`)}</image:loc>
      <image:title>${escapeXml(row.name)}</image:title>
    </image:image>`
      )
      .join('\n');

    urls.push(
      `  <url>
    <loc>${escapeXml(`${origin}/projects/${row.slug}`)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>${imageXml ? `\n${imageXml}` : ''}
  </url>`
    );
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.join('\n')}
</urlset>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=600',
    },
  });
};
