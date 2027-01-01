import type { APIRoute } from 'astro';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export const GET: APIRoute = async ({ site, request, locals }) => {
  const origin = site?.origin || new URL(request.url).origin;
  const db = locals.runtime.env.DB;

  const { results } = await db
    .prepare(
      `SELECT slug, updated_at FROM projects
       WHERE is_visible = 1 AND status != 'draft'
       ORDER BY sort_order ASC, id ASC`
    )
    .all<{ slug: string; updated_at: string }>();

  const nowIso = new Date().toISOString();
  const urls: string[] = [
    `  <url>
    <loc>${escapeXml(origin)}/</loc>
    <lastmod>${nowIso}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>`,
  ];

  for (const row of results) {
    const lastmod = row.updated_at
      ? new Date(row.updated_at.includes('T') ? row.updated_at : row.updated_at.replace(' ', 'T') + 'Z').toISOString()
      : nowIso;
    urls.push(
      `  <url>
    <loc>${escapeXml(`${origin}/projects/${row.slug}`)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`
    );
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  });
};
