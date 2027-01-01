import { ArrowLeft, Copy, Download, Github, Share2 } from 'lucide-react';
import { UiButton } from '@/components/ui/UiButton';
import { UiAccordion } from '@/components/ui/UiAccordion';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider, useToast } from '@/context/ToastContext';
import { StoreShell } from '@/components/StoreShell';
import { AppIconSvg } from '@/components/AppIconSvg';
import { AppPreview16x9 } from '@/components/AppPreview16x9';
import type { Project, Release, SiteSettings } from '@/lib/types';
import {
  formatBytes,
  formatDate,
  platformLabel,
  projectStatusMeta,
  releaseStatusMeta,
} from '@/lib/format';
import { renderSafeMarkdown } from '@/lib/markdown';

export interface ProjectDetailStoreProps {
  settings: SiteSettings;
  project: Project | null;
  releases: Release[];
  shareUrl: string;
  altStoreSourceUrl: string;
}

function ProjectDetailContent({
  settings,
  project,
  releases,
  shareUrl,
  altStoreSourceUrl,
}: ProjectDetailStoreProps) {
  const { showToast } = useToast();

  const copyText = (value: string, title: string, desc?: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    showToast(title, desc);
  };

  const activeNav =
    project?.platform === 'ios' ||
    project?.platform === 'macos' ||
    project?.platform === 'windows'
      ? project.platform
      : project && (project.platform === 'web' || project.platform === 'cli' || project.platform === 'lib')
        ? 'web-cli'
        : 'discover';

  if (!project) {
    return (
      <StoreShell
        siteName={settings.site_name}
        githubUrl={settings.github_url}
        footerText={settings.footer_text}
        altStoreSourceUrl={altStoreSourceUrl}
        activeNav="discover"
      >
        <div className="max-w-lg mx-auto my-16 rounded-3xl p-10 text-center border border-[var(--ap-border)] bg-[var(--ap-card-strong)]">
          <h1 className="text-2xl font-bold tight mb-2">Không tìm thấy ứng dụng</h1>
          <p className="text-xs text-[var(--ap-muted)] mb-6">
            Ứng dụng có thể đã bị ẩn hoặc đường dẫn không tồn tại.
          </p>
          <UiButton variant="primary" size="md" href="/" icon={<ArrowLeft />}>
            Quay lại Kho ứng dụng
          </UiButton>
        </div>
      </StoreShell>
    );
  }

  const latestRelease = releases[0] ?? null;
  const latestLive = releases.find((r) => r.status === 'live' && r.r2_key) ?? null;
  const totalDownloads = releases.reduce((sum, r) => sum + (r.download_count || 0), 0);
  const st = projectStatusMeta(project.status);

  const historyItems = releases.map((rel) => {
    const isLive = rel.status === 'live';
    const rst = releaseStatusMeta(rel.status);
    return {
      value: String(rel.id),
      trigger: (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold font-mono tabular">v{rel.version}</span>
          {rel.is_latest === 1 ? (
            <span
              className="text-[10px] font-semibold px-2 py-0.5 rounded-full text-white"
              style={{ background: 'var(--ap-blue)' }}
            >
              Mới nhất
            </span>
          ) : null}
          <span
            className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
            style={{ background: rst.bg, color: rst.color }}
          >
            {rst.label}
          </span>
          <span className="text-xs tabular text-[var(--ap-muted)]">
            • {formatDate(rel.released_at)}
            {rel.file_size_bytes > 0 ? ` • ${formatBytes(rel.file_size_bytes)}` : ''}
          </span>
        </div>
      ),
      content: (
        <div className="space-y-3 pt-1">
          {rel.changelog_md ? (
            <div
              className="ap-prose text-xs"
              dangerouslySetInnerHTML={{ __html: renderSafeMarkdown(rel.changelog_md) }}
            />
          ) : null}
          <div className="flex flex-wrap items-center gap-2">
            {isLive && rel.r2_key ? (
              <UiButton
                variant="primary"
                size="sm"
                href={`/api/download/${rel.id}`}
                icon={<Download />}
              >
                Tải về
              </UiButton>
            ) : null}
            {rel.sha256 ? (
              <UiButton
                variant="outline"
                size="sm"
                icon={<Copy />}
                onClick={() =>
                  copyText(rel.sha256, 'Đã sao chép SHA-256', `${rel.sha256.slice(0, 20)}…`)
                }
              >
                SHA-256: {rel.sha256.slice(0, 12)}…
              </UiButton>
            ) : null}
          </div>
        </div>
      ),
    };
  });

  return (
    <StoreShell
      siteName={settings.site_name}
      githubUrl={settings.github_url}
      footerText={settings.footer_text}
      altStoreSourceUrl={altStoreSourceUrl}
      activeNav={activeNav}
    >
      <div className="max-w-4xl space-y-6">
        <div>
          <UiButton variant="ghost" size="sm" href="/" icon={<ArrowLeft />}>
            Tất cả ứng dụng
          </UiButton>
        </div>

        {/* PRODUCT HEADER */}
        <section className="rounded-[24px] p-6 sm:p-7 border border-[var(--ap-border)] bg-[var(--ap-card-strong)] shadow-[var(--ap-shadow)]">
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
                <h1 className="text-2xl sm:text-3xl font-bold tight">{project.name}</h1>
                <span
                  className="px-2.5 py-0.5 rounded-full text-xs font-semibold"
                  style={{ background: st.bg, color: st.color }}
                >
                  {st.label}
                </span>
              </div>

              <p className="text-sm leading-relaxed text-[var(--ap-muted)] max-w-2xl">
                {project.tagline}
              </p>

              <div className="flex flex-wrap items-center gap-2.5 mt-4">
                {latestLive ? (
                  <UiButton
                    variant="primary"
                    size="md"
                    href={`/api/download/${latestLive.id}`}
                    icon={<Download />}
                  >
                    Tải miễn phí v{latestLive.version}
                  </UiButton>
                ) : null}

                {project.repo_url ? (
                  <UiButton
                    variant="outline"
                    size="md"
                    href={project.repo_url}
                    target="_blank"
                    rel="noreferrer"
                    icon={<Github />}
                  >
                    Mã nguồn GitHub
                  </UiButton>
                ) : null}

                <UiButton
                  variant="outline"
                  size="md"
                  icon={<Share2 />}
                  onClick={() => copyText(shareUrl, 'Đã sao chép liên kết ứng dụng', shareUrl)}
                >
                  Chia sẻ
                </UiButton>
              </div>
            </div>
          </div>

          {/* 5-COLUMN SPEC STRIP */}
          <div className="grid grid-cols-2 sm:grid-cols-5 pt-5 mt-6 text-center border-t border-[var(--ap-border)]">
            <div className="px-3 py-1.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ap-muted)]">
                Phiên bản
              </div>
              <div className="text-sm font-bold font-mono tabular mt-1">
                {latestRelease ? `v${latestRelease.version}` : '—'}
              </div>
            </div>
            <div className="px-3 py-1.5 border-l border-[var(--ap-border)]">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ap-muted)]">
                Dung lượng
              </div>
              <div className="text-sm font-bold tabular mt-1">
                {latestLive && latestLive.file_size_bytes > 0
                  ? formatBytes(latestLive.file_size_bytes)
                  : '—'}
              </div>
            </div>
            <div className="px-3 py-1.5 sm:border-l border-t sm:border-t-0 border-[var(--ap-border)]">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ap-muted)]">
                Nền tảng
              </div>
              <div className="text-sm font-bold mt-1">{platformLabel(project.platform)}</div>
            </div>
            <div className="px-3 py-1.5 border-l border-t sm:border-t-0 border-[var(--ap-border)]">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ap-muted)]">
                Giấy phép
              </div>
              <div className="text-sm font-bold mt-1">{project.license || 'MIT'}</div>
            </div>
            <div className="col-span-2 sm:col-span-1 px-3 py-1.5 sm:border-l border-t sm:border-t-0 border-[var(--ap-border)]">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ap-muted)]">
                Lượt tải
              </div>
              <div className="text-sm font-bold tabular mt-1">
                {totalDownloads.toLocaleString('vi-VN')}
              </div>
            </div>
          </div>
        </section>

        {/* LARGE 16:9 PREVIEW */}
        <section className="rounded-[24px] overflow-hidden border border-[var(--ap-border)] shadow-[var(--ap-shadow)]">
          <AppPreview16x9 project={project} showBadge={false} />
        </section>

        {/* WHAT'S NEW */}
        {latestRelease && latestRelease.changelog_md ? (
          <section className="rounded-[20px] p-5 sm:p-6 border border-[var(--ap-border)] bg-[var(--ap-card-strong)]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <h2 className="text-base font-bold tight">Có gì mới ở v{latestRelease.version}</h2>
              <span className="text-xs tabular text-[var(--ap-muted)]">
                {formatDate(latestRelease.released_at)}
              </span>
            </div>
            <div
              className="ap-prose text-xs sm:text-sm"
              dangerouslySetInnerHTML={{ __html: renderSafeMarkdown(latestRelease.changelog_md) }}
            />
            {latestLive && latestLive.sha256 ? (
              <div className="mt-4 pt-3 border-t border-[var(--ap-border)] flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-mono text-[var(--ap-muted)]">
                  {latestLive.file_name}
                </span>
                <UiButton
                  variant="outline"
                  size="sm"
                  icon={<Copy />}
                  onClick={() =>
                    copyText(
                      latestLive.sha256,
                      'Đã sao chép SHA-256',
                      `${latestLive.sha256.slice(0, 20)}…`
                    )
                  }
                >
                  SHA-256: {latestLive.sha256.slice(0, 12)}…
                </UiButton>
              </div>
            ) : null}
          </section>
        ) : null}

        {/* TAGS */}
        {project.tags.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {project.tags.map((tag) => (
              <span
                key={tag}
                className="px-3 py-1 rounded-full text-xs font-medium border border-[var(--ap-border)] bg-[var(--ap-card)] text-[var(--ap-muted)]"
              >
                {tag}
              </span>
            ))}
          </div>
        ) : null}

        {/* DESCRIPTION MARKDOWN */}
        {project.description_md ? (
          <section className="rounded-[20px] p-6 sm:p-7 border border-[var(--ap-border)] bg-[var(--ap-card-strong)]">
            <div
              className="ap-prose"
              dangerouslySetInnerHTML={{ __html: renderSafeMarkdown(project.description_md) }}
            />
          </section>
        ) : null}

        {/* VERSION HISTORY */}
        <section>
          <h2 className="text-lg font-bold tight mb-3.5">Lịch sử phiên bản</h2>
          {historyItems.length === 0 ? (
            <div className="rounded-2xl p-8 text-center text-xs border border-[var(--ap-border)] bg-[var(--ap-card)] text-[var(--ap-muted)]">
              Chưa có phiên bản nào cho ứng dụng này.
            </div>
          ) : (
            <UiAccordion
              items={historyItems}
              defaultValue={releases[0] ? [String(releases[0].id)] : undefined}
            />
          )}
        </section>
      </div>
    </StoreShell>
  );
}

export function ProjectDetailStoreApp(props: ProjectDetailStoreProps) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <ProjectDetailContent {...props} />
      </ToastProvider>
    </ThemeProvider>
  );
}
