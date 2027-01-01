import { ArrowLeft, Copy, Download, Github, Share2 } from 'lucide-react';
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from '@ui-sdk/react/accordion';
import { Button } from '@ui-sdk/react/button';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider, useToast } from '@/context/ToastContext';
import { PublicHeader } from '@/components/PublicHeader';
import { AppIconSvg } from '@/components/AppIconSvg';
import type { Project, Release, SiteSettings } from '@/lib/types';
import {
  formatBytes,
  formatDate,
  platformLabel,
  projectStatusMeta,
  releaseStatusMeta,
} from '@/lib/format';
import { renderSafeMarkdown } from '@/lib/markdown';

export interface ProjectDetailProps {
  settings: SiteSettings;
  project: Project | null;
  releases: Release[];
  shareUrl: string;
}

function ProjectDetailContent({
  settings,
  project,
  releases,
  shareUrl,
}: ProjectDetailProps) {
  const { showToast } = useToast();

  const copyText = (value: string, title: string, desc?: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    showToast(title, desc);
  };

  if (!project) {
    return (
      <div className="min-h-screen flex flex-col">
        <PublicHeader siteName={settings.site_name} githubUrl={settings.github_url} />
        <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-24 text-center">
          <div className="ui-card p-10 inline-flex flex-col items-center gap-4">
            <h1 className="text-2xl font-bold tight">Không tìm thấy ứng dụng</h1>
            <p className="text-sm" style={{ color: 'var(--ui-muted-foreground)' }}>
              Ứng dụng có thể đã bị ẩn hoặc đường dẫn không tồn tại.
            </p>
            <Button data-variant="solid" render={<a href="/" />}>
              <ArrowLeft aria-hidden="true" />
              <span>Quay lại Kho ứng dụng</span>
            </Button>
          </div>
        </main>
      </div>
    );
  }

  const latestRelease = releases[0] ?? null;
  const latestLive = releases.find((r) => r.status === 'live' && r.r2_key) ?? null;
  const totalDownloads = releases.reduce((sum, r) => sum + (r.download_count || 0), 0);
  const st = projectStatusMeta(project.status);

  return (
    <div className="min-h-screen flex flex-col">
      <PublicHeader siteName={settings.site_name} githubUrl={settings.github_url} />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 pt-6 pb-16 space-y-6">
        <div>
          <Button render={<a href="/" />}>
            <ArrowLeft aria-hidden="true" />
            <span>Tất cả ứng dụng</span>
          </Button>
        </div>

        {/* PRODUCT HEADER CARD */}
        <section className="ui-card p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row items-start gap-5">
            <AppIconSvg
              name={project.name}
              slug={project.slug}
              iconUrl={project.icon_url}
              accentGradient={project.accent_gradient}
              size="lg"
            />

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
                <h1 className="text-2xl sm:text-4xl font-bold tight">{project.name}</h1>
                <span
                  className="px-2.5 py-0.5 rounded-full text-xs font-semibold"
                  style={{ background: st.bg, color: st.color }}
                >
                  {st.label}
                </span>
              </div>
              <p
                className="text-sm sm:text-base leading-relaxed max-w-2xl"
                style={{ color: 'var(--ui-muted-foreground)' }}
              >
                {project.tagline}
              </p>

              <div className="flex flex-wrap items-center gap-2 mt-5">
                {latestLive ? (
                  <Button
                    data-variant="solid"
                    render={<a href={`/api/download/${latestLive.id}`} />}
                  >
                    <Download aria-hidden="true" />
                    <span>Tải miễn phí v{latestLive.version}</span>
                  </Button>
                ) : null}

                {project.repo_url ? (
                  <Button
                    render={<a href={project.repo_url} target="_blank" rel="noreferrer" />}
                  >
                    <Github aria-hidden="true" />
                    <span>Mã nguồn GitHub</span>
                  </Button>
                ) : null}

                <Button
                  onClick={() => copyText(shareUrl, 'Đã sao chép liên kết ứng dụng', shareUrl)}
                >
                  <Share2 aria-hidden="true" />
                  <span>Chia sẻ</span>
                </Button>
              </div>
            </div>
          </div>

          {/* 5-COLUMN SPEC STRIP */}
          <div
            className="grid grid-cols-2 sm:grid-cols-5 pt-5 mt-6 text-center border-t"
            style={{ borderColor: 'var(--ui-border)' }}
          >
            <div className="px-3 py-1.5">
              <div
                className="text-[10px] font-semibold uppercase tracking-wider"
                style={{ color: 'var(--ui-muted-foreground)' }}
              >
                Phiên bản
              </div>
              <div className="text-sm font-bold font-mono tabular mt-1">
                {latestRelease ? `v${latestRelease.version}` : '—'}
              </div>
            </div>
            <div className="px-3 py-1.5 border-l" style={{ borderColor: 'var(--ui-border)' }}>
              <div
                className="text-[10px] font-semibold uppercase tracking-wider"
                style={{ color: 'var(--ui-muted-foreground)' }}
              >
                Dung lượng
              </div>
              <div className="text-sm font-bold tabular mt-1">
                {latestLive && latestLive.file_size_bytes > 0
                  ? formatBytes(latestLive.file_size_bytes)
                  : '—'}
              </div>
            </div>
            <div
              className="px-3 py-1.5 sm:border-l border-t sm:border-t-0"
              style={{ borderColor: 'var(--ui-border)' }}
            >
              <div
                className="text-[10px] font-semibold uppercase tracking-wider"
                style={{ color: 'var(--ui-muted-foreground)' }}
              >
                Nền tảng
              </div>
              <div className="text-sm font-bold mt-1">{platformLabel(project.platform)}</div>
            </div>
            <div
              className="px-3 py-1.5 border-l border-t sm:border-t-0"
              style={{ borderColor: 'var(--ui-border)' }}
            >
              <div
                className="text-[10px] font-semibold uppercase tracking-wider"
                style={{ color: 'var(--ui-muted-foreground)' }}
              >
                Giấy phép
              </div>
              <div className="text-sm font-bold mt-1">{project.license || 'MIT'}</div>
            </div>
            <div
              className="col-span-2 sm:col-span-1 px-3 py-1.5 sm:border-l border-t sm:border-t-0"
              style={{ borderColor: 'var(--ui-border)' }}
            >
              <div
                className="text-[10px] font-semibold uppercase tracking-wider"
                style={{ color: 'var(--ui-muted-foreground)' }}
              >
                Lượt tải
              </div>
              <div className="text-sm font-bold tabular mt-1">
                {totalDownloads.toLocaleString('vi-VN')}
              </div>
            </div>
          </div>
        </section>

        {/* WHAT'S NEW */}
        {latestRelease && latestRelease.changelog_md ? (
          <section className="ui-card p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <h2 className="text-base font-bold tight">Có gì mới ở v{latestRelease.version}</h2>
              <span
                className="text-xs tabular"
                style={{ color: 'var(--ui-muted-foreground)' }}
              >
                {formatDate(latestRelease.released_at)}
              </span>
            </div>
            <div
              className="ap-prose text-xs sm:text-sm"
              dangerouslySetInnerHTML={{ __html: renderSafeMarkdown(latestRelease.changelog_md) }}
            />
            {latestLive && latestLive.sha256 ? (
              <div
                className="mt-4 pt-3 flex flex-wrap items-center justify-between gap-3 border-t"
                style={{ borderColor: 'var(--ui-border)' }}
              >
                <span
                  className="text-xs font-mono"
                  style={{ color: 'var(--ui-muted-foreground)' }}
                >
                  {latestLive.file_name}
                </span>
                <Button
                  onClick={() =>
                    copyText(
                      latestLive.sha256,
                      'Đã sao chép SHA-256',
                      `${latestLive.sha256.slice(0, 20)}…`
                    )
                  }
                >
                  <Copy aria-hidden="true" />
                  <span>SHA-256: {latestLive.sha256.slice(0, 12)}…</span>
                </Button>
              </div>
            ) : null}
          </section>
        ) : null}

        {/* COVER IMAGE */}
        {project.cover_url ? (
          <div className="ui-card p-2 overflow-hidden">
            <img
              src={project.cover_url}
              alt={project.name}
              className="w-full max-h-[460px] object-cover rounded-xl"
            />
          </div>
        ) : null}

        {/* TAGS */}
        {project.tags.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {project.tags.map((tag) => (
              <span
                key={tag}
                className="px-3 py-1 rounded-full text-xs font-medium border"
                style={{
                  background: 'var(--ui-surface)',
                  borderColor: 'var(--ui-border)',
                  color: 'var(--ui-muted-foreground)',
                }}
              >
                {tag}
              </span>
            ))}
          </div>
        ) : null}

        {/* DESCRIPTION MARKDOWN */}
        {project.description_md ? (
          <section className="ui-card p-6 sm:p-8">
            <div
              className="ap-prose"
              dangerouslySetInnerHTML={{ __html: renderSafeMarkdown(project.description_md) }}
            />
          </section>
        ) : null}

        {/* VERSION HISTORY */}
        <section>
          <h2 className="text-xl font-bold tight mb-4">Lịch sử phiên bản</h2>
          {releases.length === 0 ? (
            <div
              className="ui-card p-8 text-center text-xs"
              style={{ color: 'var(--ui-muted-foreground)' }}
            >
              Chưa có phiên bản nào cho ứng dụng này.
            </div>
          ) : (
            <Accordion
              defaultValue={releases[0] ? [String(releases[0].id)] : undefined}
              className="w-full ui-card overflow-hidden"
            >
              {releases.map((rel) => {
                const isLive = rel.status === 'live';
                const relStatus = releaseStatusMeta(rel.status);
                return (
                  <AccordionItem key={rel.id} value={String(rel.id)} className="px-4">
                    <AccordionHeader>
                      <AccordionTrigger>
                        <div className="flex flex-wrap items-center gap-2 text-left">
                          <span className="text-sm font-bold font-mono tabular">
                            v{rel.version}
                          </span>
                          {rel.is_latest === 1 ? (
                            <span
                              className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                              style={{
                                background: 'var(--ui-primary)',
                                color: 'var(--ui-primary-foreground)',
                              }}
                            >
                              Mới nhất
                            </span>
                          ) : null}
                          <span
                            className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                            style={{ background: relStatus.bg, color: relStatus.color }}
                          >
                            {relStatus.label}
                          </span>
                          <span
                            className="text-xs tabular font-normal"
                            style={{ color: 'var(--ui-muted-foreground)' }}
                          >
                            • {formatDate(rel.released_at)}
                            {rel.file_size_bytes > 0
                              ? ` • ${formatBytes(rel.file_size_bytes)}`
                              : ''}
                          </span>
                        </div>
                      </AccordionTrigger>
                    </AccordionHeader>

                    <AccordionPanel>
                      <div className="space-y-3 pb-1">
                        {rel.changelog_md ? (
                          <div
                            className="ap-prose text-xs"
                            dangerouslySetInnerHTML={{
                              __html: renderSafeMarkdown(rel.changelog_md),
                            }}
                          />
                        ) : null}
                        <div className="flex flex-wrap items-center gap-2">
                          {isLive && rel.r2_key ? (
                            <Button
                              data-variant="solid"
                              render={<a href={`/api/download/${rel.id}`} />}
                            >
                              <Download aria-hidden="true" />
                              <span>Tải về</span>
                            </Button>
                          ) : null}
                          {rel.sha256 ? (
                            <Button
                              onClick={() =>
                                copyText(
                                  rel.sha256,
                                  'Đã sao chép SHA-256',
                                  `${rel.sha256.slice(0, 20)}…`
                                )
                              }
                            >
                              <Copy aria-hidden="true" />
                              <span>SHA-256: {rel.sha256.slice(0, 12)}…</span>
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    </AccordionPanel>
                  </AccordionItem>
                );
              })}
            </Accordion>
          )}
        </section>
      </main>

      <footer
        className="mt-auto py-7 px-4 sm:px-6 text-xs border-t"
        style={{
          borderColor: 'var(--ui-border)',
          color: 'var(--ui-muted-foreground)',
        }}
      >
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <span>{settings.footer_text}</span>
          <div className="flex items-center gap-4">
            {settings.github_url ? (
              <a
                href={settings.github_url}
                target="_blank"
                rel="noreferrer"
                style={{ color: 'var(--ui-foreground)' }}
              >
                GitHub
              </a>
            ) : null}
            <a href="/source.json" style={{ color: 'inherit' }}>
              AltStore Source
            </a>
            <a href="/sitemap.xml" style={{ color: 'inherit' }}>
              Sitemap
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function ProjectDetailApp(props: ProjectDetailProps) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <ProjectDetailContent {...props} />
      </ToastProvider>
    </ThemeProvider>
  );
}
