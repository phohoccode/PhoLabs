import type { APIRoute } from 'astro';
import { getSiteSettings, parseScreenshots, type ProjectRow, type ReleaseRow } from '../../worker/lib/db';

/**
 * AltStore / SideStore compatible JSON source feed generated dynamically.
 */
export const GET: APIRoute = async ({ site, request, locals }) => {
  const origin = site?.origin || new URL(request.url).origin;
  const db = locals.runtime.env.DB;

  const [settings, iosProjectsRes, iosReleasesRes] = await Promise.all([
    getSiteSettings(db),
    db
      .prepare(
        `SELECT * FROM projects
         WHERE is_visible = 1 AND platform = 'ios' AND status != 'draft'
         ORDER BY sort_order ASC, id ASC`
      )
      .all<ProjectRow>(),
    db
      .prepare(
        `SELECT r.* FROM releases r
         INNER JOIN projects p ON p.id = r.project_id
         WHERE p.is_visible = 1 AND p.platform = 'ios' AND r.status = 'live'
           AND (r.r2_key != '' OR COALESCE(r.external_url, '') != '')
         ORDER BY r.is_latest DESC, r.released_at DESC, r.id DESC`
      )
      .all<ReleaseRow>(),
  ]);

  const releasesByProject = new Map<number, ReleaseRow[]>();
  for (const rel of iosReleasesRes.results) {
    const list = releasesByProject.get(rel.project_id) ?? [];
    list.push(rel);
    releasesByProject.set(rel.project_id, list);
  }

  const apps = iosProjectsRes.results
    .filter((p) => (releasesByProject.get(p.id)?.length ?? 0) > 0)
    .map((p) => {
      const versions = (releasesByProject.get(p.id) ?? []).map((rel) => {
        const isoDate = rel.released_at
          ? new Date(rel.released_at.includes('T') ? rel.released_at : rel.released_at.replace(' ', 'T') + 'Z').toISOString()
          : new Date().toISOString();
        return {
          version: rel.version,
          date: isoDate,
          localizedDescription: rel.changelog_md || `${p.name} v${rel.version}`,
          downloadURL: `${origin}/api/download/${rel.id}`,
          size: rel.file_size_bytes || 0,
        };
      });

      const latest = versions[0];
      const screenshots = parseScreenshots(p.screenshots_json).map((k) => `${origin}/api/media/${k}`);
      if (screenshots.length === 0 && p.cover_key) {
        screenshots.push(`${origin}/api/media/${p.cover_key}`);
      }
      return {
        name: p.name,
        bundleIdentifier: `xyz.phodev.${p.slug.replace(/[^a-z0-9]/gi, '')}`,
        developerName: settings.site_name,
        subtitle: p.tagline,
        localizedDescription: p.description_md || p.tagline,
        iconURL: p.icon_key ? `${origin}/api/media/${p.icon_key}` : undefined,
        tintColor: '#0071E3',
        category: 'utilities',
        screenshotURLs: screenshots,
        version: latest?.version,
        versionDate: latest?.date,
        versionDescription: latest?.localizedDescription,
        downloadURL: latest?.downloadURL,
        size: latest?.size,
        versions,
      };
    });

  const payload = {
    name: settings.site_name,
    subtitle: settings.hero_subtitle,
    description: settings.hero_subtitle,
    identifier: 'xyz.phodev.ipa.source',
    sourceURL: `${origin}/source.json`,
    website: origin,
    tintColor: '#0071E3',
    apps,
    news: [],
  };

  return new Response(JSON.stringify(payload, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=60',
      'Access-Control-Allow-Origin': '*',
    },
  });
};
