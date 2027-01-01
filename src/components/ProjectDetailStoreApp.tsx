import { useCallback, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Copy,
  Download,
  Github,
  Share2,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { UiButton } from '@/components/ui/UiButton';
import { UiAccordion } from '@/components/ui/UiAccordion';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider, useToast } from '@/context/ToastContext';
import { UserAuthProvider } from '@/context/UserAuthContext';
import { StoreShell } from '@/components/StoreShell';
import { GoogleAuthButton } from '@/components/GoogleAuthButton';
import { AppIconSvg } from '@/components/AppIconSvg';
import { ScreenshotGallery } from '@/components/ScreenshotGallery';
import { AppReviewsSection } from '@/components/AppReviewsSection';
import { Reveal } from '@/components/Motion';
import type { Project, PublicUser, Release, ReviewDeviceType, SiteSettings } from '@/lib/types';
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
  relatedProjects: Project[];
  shareUrl: string;
  altStoreSourceUrl: string;
  initialUser?: PublicUser | null;
}

function ProjectDetailContent({
  settings,
  project,
  releases,
  relatedProjects,
  shareUrl,
  altStoreSourceUrl,
}: ProjectDetailStoreProps) {
  const { showToast } = useToast();
  const [liveRating, setLiveRating] = useState({
    average: project?.avg_rating ?? 0,
    total: project?.review_count ?? 0,
  });

  const handleSummaryChange = useCallback((next: { average: number; total: number }) => {
    setLiveRating(next);
  }, []);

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

  const topBar = (
    <div className="hidden lg:block sticky top-0 z-20 glass-bar border-b border-[var(--ap-border)]">
      <div className="max-w-6xl mx-auto px-8 h-14 flex items-center justify-between gap-4">
        <a
          href="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--ap-muted)] hover:text-[var(--ap-text)] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại Kho ứng dụng</span>
        </a>
        <GoogleAuthButton />
      </div>
    </div>
  );

  if (!project) {
    return (
      <StoreShell
        siteName={settings.site_name}
        githubUrl={settings.github_url}
        footerText={settings.footer_text}
        altStoreSourceUrl={altStoreSourceUrl}
        activeNav="discover"
        topBar={topBar}
      >
        <div className="max-w-lg mx-auto my-16 py-10 text-center border-y border-[var(--ap-border)]">
          <h1 className="text-2xl sm:text-3xl font-bold tight mb-2">Không tìm thấy ứng dụng</h1>
          <p className="text-sm text-[var(--ap-muted)] mb-6">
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
  const heroBgImage = project.cover_url || project.screenshot_urls?.[0] || '';
  const defaultReviewDevice: ReviewDeviceType =
    project.platform === 'macos' || project.platform === 'windows' || project.platform === 'cli'
      ? 'desktop'
      : 'phone';

  const historyItems = releases.map((rel) => {
    const isLive = rel.status === 'live';
    const rst = releaseStatusMeta(rel.status);
    return {
      value: String(rel.id),
      trigger: (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[15px] font-bold font-mono tabular">v{rel.version}</span>
          {rel.is_latest === 1 ? (
            <span
              className="text-[11px] font-semibold px-2 py-0.5 rounded-full text-white"
              style={{ background: 'var(--ap-blue)' }}
            >
              Mới nhất
            </span>
          ) : null}
          <span
            className="text-xs font-semibold px-2.5 py-0.5 rounded-full"
            style={{ background: rst.bg, color: rst.color }}
          >
            {rst.label}
          </span>
          <span className="text-[13px] tabular text-[var(--ap-muted)]">
            • {formatDate(rel.released_at)}
            {rel.file_size_bytes > 0 ? ` • ${formatBytes(rel.file_size_bytes)}` : ''}
          </span>
        </div>
      ),
      content: (
        <div className="space-y-3 pt-1">
          {rel.changelog_md ? (
            <div
              className="ap-prose text-sm"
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

  // CH PLAY CINEMATIC DARK HERO BANNER (Image 3)
  const fullBleedHero = (
    <section className="relative overflow-hidden bg-[#181A1F] text-white border-b border-white/10">
      {/* Background Cover Image on the right with smooth Play Store fade mask */}
      <div className="pointer-events-none absolute inset-0">
        {heroBgImage ? (
          <img
            src={heroBgImage}
            alt=""
            aria-hidden="true"
            className="absolute right-0 top-0 h-full w-full lg:w-[62%] object-cover opacity-55 lg:opacity-75"
          />
        ) : (
          <div
            aria-hidden="true"
            className="absolute right-0 top-0 h-full w-full lg:w-[62%] opacity-60"
            style={{
              background:
                project.accent_gradient ||
                'linear-gradient(135deg, #061A3A 0%, #0A4D9C 52%, #0071E3 100%)',
            }}
          />
        )}
        {/* Left-to-right & bottom dark cinema fade */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, #181A1F 0%, #181A1F 34%, rgba(24,26,31,0.82) 55%, rgba(24,26,31,0.28) 85%, rgba(24,26,31,0.45) 100%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(24,26,31,0.2) 0%, rgba(24,26,31,0) 45%, #181A1F 100%)',
          }}
        />
      </div>

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-10 lg:py-12">
        <div className="lg:hidden mb-4">
          <a
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/75 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Tất cả ứng dụng</span>
          </a>
        </div>

        <div className="max-w-2xl space-y-5 animate-page-in">
          {/* App Title + Publisher */}
          <div>
            <div className="flex flex-wrap items-center gap-3 mb-2">
              <h1 className="text-3xl sm:text-4xl lg:text-[42px] leading-[1.15] font-bold tight text-white">
                {project.name}
              </h1>
              <span
                className="px-2.5 py-0.5 rounded-full text-xs font-semibold"
                style={{ background: st.bg, color: st.color === 'var(--ap-green)' ? '#4ADE80' : '#FACC15' }}
              >
                {st.label}
              </span>
            </div>
            <div className="text-sm font-semibold text-[#60A5FA]">{settings.site_name}</div>
            <div className="text-xs text-white/65 mt-0.5">
              Không quảng cáo • Mã nguồn mở • Giấy phép {project.license || 'MIT'}
            </div>
          </div>

          {/* Icon + Play Store Horizontal Spec Row */}
          <div className="flex flex-wrap items-center gap-5 pt-1">
            <AppIconSvg
              name={project.name}
              slug={project.slug}
              iconUrl={project.icon_url}
              accentGradient={project.accent_gradient}
              size="md"
            />

            <div className="flex flex-wrap items-center divide-x divide-white/15">
              <a href="#reviews" className="pr-4 hover:opacity-85 transition-opacity">
                <div className="inline-flex items-center gap-1 text-sm font-bold tabular text-white">
                  <span>
                    {liveRating.total > 0 ? liveRating.average.toFixed(1).replace('.', ',') : 'Mới'}
                  </span>
                  <Star className="w-3.5 h-3.5 fill-current text-[#60A5FA]" />
                </div>
                <div className="text-[11px] text-white/65 tabular mt-0.5">
                  {liveRating.total > 0
                    ? `${liveRating.total.toLocaleString('vi-VN')} bài đánh giá`
                    : 'Chưa có đánh giá'}
                </div>
              </a>

              <div className="px-4">
                <div className="text-sm font-bold tabular text-white">
                  {totalDownloads.toLocaleString('vi-VN')}
                </div>
                <div className="text-[11px] text-white/65 mt-0.5">Lượt tải xuống</div>
              </div>

              <div className="px-4">
                <div className="text-sm font-bold tabular text-white">
                  {latestLive && latestLive.file_size_bytes > 0
                    ? formatBytes(latestLive.file_size_bytes)
                    : latestRelease
                      ? `v${latestRelease.version}`
                      : '—'}
                </div>
                <div className="text-[11px] text-white/65 mt-0.5">
                  {latestLive && latestLive.file_size_bytes > 0 ? 'Dung lượng' : 'Phiên bản'}
                </div>
              </div>

              <div className="pl-4">
                <div className="text-sm font-bold text-white">{platformLabel(project.platform)}</div>
                <div className="text-[11px] text-white/65 mt-0.5">
                  {latestRelease ? `v${latestRelease.version}` : 'Nền tảng'}
                </div>
              </div>
            </div>
          </div>

          {/* CTA Buttons Row matching Image 3 (PhoLabs Primary Blue) */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            {latestLive ? (
              <a
                href={`/api/download/${latestLive.id}`}
                className="font-display h-11 px-6 rounded-xl inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#0071E3] hover:bg-[#0066CC] active:scale-[0.98] transition-all shadow-lg"
              >
                <Download className="w-4 h-4" />
                <span>Tải miễn phí v{latestLive.version}</span>
              </a>
            ) : (
              <span className="font-display h-11 px-6 rounded-xl inline-flex items-center justify-center text-sm font-semibold text-white/80 bg-white/10 border border-white/15">
                Đang phát triển • Sắp ra mắt
              </span>
            )}

            {project.repo_url ? (
              <a
                href={project.repo_url}
                target="_blank"
                rel="noreferrer"
                className="font-display h-11 px-5 rounded-xl inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-white/10 hover:bg-white/18 border border-white/15 active:scale-[0.98] transition-all"
              >
                <Github className="w-4 h-4" />
                <span>Mã nguồn GitHub</span>
              </a>
            ) : null}

            <button
              type="button"
              onClick={() => copyText(shareUrl, 'Đã sao chép liên kết ứng dụng', shareUrl)}
              className="font-display h-10 px-3.5 rounded-xl inline-flex items-center gap-1.5 text-sm font-semibold text-[#60A5FA] hover:bg-white/8 cursor-pointer transition-colors"
            >
              <Share2 className="w-4 h-4" />
              <span>Chia sẻ</span>
            </button>
          </div>

          <p className="text-sm leading-relaxed text-white/75 max-w-xl">{project.tagline}</p>
        </div>
      </div>
    </section>
  );

  return (
    <StoreShell
      siteName={settings.site_name}
      githubUrl={settings.github_url}
      footerText={settings.footer_text}
      altStoreSourceUrl={altStoreSourceUrl}
      activeNav={activeNav}
      topBar={topBar}
      fullBleedTop={fullBleedHero}
    >
      {/* CH PLAY 2-COLUMN BODY (Images 5 & 6) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* LEFT MAIN COLUMN (8 cols) */}
        <div className="lg:col-span-8 min-w-0 space-y-8">
          {/* 1. HORIZONTAL SCREENSHOT GALLERY + LIGHTBOX (Image 5) */}
          <ScreenshotGallery project={project} />

          {/* 2. ABOUT THIS APP (Image 5) */}
          <Reveal>
            <section className="space-y-4">
              <div className="inline-flex items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-bold tight">Giới thiệu về ứng dụng này</h2>
                <ArrowRight className="w-5 h-5 text-[var(--ap-muted)]" />
              </div>

              {project.description_md ? (
                <div
                  className="ap-prose"
                  dangerouslySetInnerHTML={{ __html: renderSafeMarkdown(project.description_md) }}
                />
              ) : (
                <p className="text-sm leading-relaxed text-[var(--ap-muted)]">{project.tagline}</p>
              )}

              {project.tags.length > 0 ? (
                <div className="flex flex-wrap gap-2 pt-2">
                  {project.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-3.5 py-1 rounded-full text-[13px] font-medium border border-[var(--ap-border)] bg-[var(--ap-bg-alt)] text-[var(--ap-text)]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              ) : null}
            </section>
          </Reveal>

          {/* 3. WHAT'S NEW */}
          {latestRelease && latestRelease.changelog_md ? (
            <Reveal>
              <section className="pt-7 border-t border-[var(--ap-border)]">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h2 className="text-xl font-bold tight">Có gì mới ở v{latestRelease.version}</h2>
                  <span className="text-[13px] tabular text-[var(--ap-muted)]">
                    {formatDate(latestRelease.released_at)}
                  </span>
                </div>
                <div
                  className="ap-prose text-sm sm:text-[15px]"
                  dangerouslySetInnerHTML={{ __html: renderSafeMarkdown(latestRelease.changelog_md) }}
                />
                {latestLive && latestLive.sha256 ? (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[13px] font-mono text-[var(--ap-muted)]">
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
            </Reveal>
          ) : null}

          {/* 4. PLAY STORE RATINGS & REVIEWS (Image 6) */}
          <Reveal>
            <AppReviewsSection
              projectSlug={project.slug}
              projectName={project.name}
              defaultDevice={defaultReviewDevice}
              onSummaryChange={handleSummaryChange}
            />
          </Reveal>

          {/* 5. VERSION HISTORY */}
          <Reveal>
            <section className="pt-7 border-t border-[var(--ap-border)]">
              <h2 className="text-xl font-bold tight mb-3.5">Lịch sử phiên bản</h2>
              {historyItems.length === 0 ? (
                <div className="border-y border-[var(--ap-border)] py-8 text-center text-sm text-[var(--ap-muted)]">
                  Chưa có phiên bản nào cho ứng dụng này.
                </div>
              ) : (
                <UiAccordion
                  items={historyItems}
                  defaultValue={releases[0] ? [String(releases[0].id)] : undefined}
                />
              )}
            </section>
          </Reveal>
        </div>

        {/* RIGHT SIDEBAR COLUMN (4 cols — Images 5 & 6) */}
        <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-20">
          {/* Privacy & Open Source Assurance Card (Image 5 right column) */}
          <div className="rounded-2xl border border-[var(--ap-border)] bg-[var(--ap-bg-alt)] p-5 space-y-3.5">
            <div className="flex items-center gap-2.5">
              <span
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                style={{ background: 'var(--ap-blue-soft)', color: 'var(--ap-blue)' }}
              >
                <ShieldCheck className="w-5 h-5" />
              </span>
              <div>
                <div className="text-[15px] font-bold text-[var(--ap-text)]">An toàn &amp; Minh bạch</div>
                <div className="text-xs text-[var(--ap-muted)]">
                  Cam kết từ {settings.site_name}
                </div>
              </div>
            </div>

            <ul className="space-y-2 text-[13px] text-[var(--ap-muted)] pt-1 border-t border-[var(--ap-border)]">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[var(--ap-blue)]" />
                <span>Miễn phí 100%, không chứa quảng cáo</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[var(--ap-blue)]" />
                <span>Mã nguồn mở ({project.license || 'MIT'}), kiểm chứng công khai</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[var(--ap-blue)]" />
                <span>Tương thích: {platformLabel(project.platform)}</span>
              </li>
              {latestLive?.sha256 ? (
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-[var(--ap-blue)]" />
                  <span>Có mã kiểm tra toàn vẹn SHA-256</span>
                </li>
              ) : null}
            </ul>

            {project.platform === 'ios' ? (
              <div className="pt-2 border-t border-[var(--ap-border)]">
                <button
                  type="button"
                  onClick={() => copyText(altStoreSourceUrl, 'Đã sao chép AltStore Source', altStoreSourceUrl)}
                  className="w-full h-9 px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 border border-[var(--ap-border-strong)] bg-[var(--ap-card-strong)] text-[var(--ap-text)] hover:bg-[var(--ap-card)] cursor-pointer transition-colors"
                >
                  <Copy className="w-3.5 h-3.5 text-[var(--ap-blue)]" />
                  <span>Sao chép nguồn AltStore / SideStore</span>
                </button>
              </div>
            ) : null}
          </div>

          {/* More apps by PhoLabs (Image 6 right column) */}
          {relatedProjects.length > 0 ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold tight text-[var(--ap-text)]">
                  Các mục khác của {settings.site_name}
                </h3>
                <a
                  href="/"
                  className="text-xs font-semibold text-[var(--ap-blue)] hover:opacity-80 transition-opacity"
                >
                  Tất cả
                </a>
              </div>

              <div className="space-y-1">
                {relatedProjects.map((relApp) => (
                  <a
                    key={relApp.id}
                    href={`/projects/${relApp.slug}`}
                    className="group flex items-center gap-3 p-2.5 -mx-2.5 rounded-2xl hover:bg-[var(--ap-bg-alt)] transition-colors"
                  >
                    <AppIconSvg
                      name={relApp.name}
                      slug={relApp.slug}
                      iconUrl={relApp.icon_url}
                      accentGradient={relApp.accent_gradient}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-[var(--ap-text)] group-hover:text-[var(--ap-blue)] transition-colors truncate">
                        {relApp.name}
                      </div>
                      <div className="text-xs text-[var(--ap-muted)] truncate">
                        {platformLabel(relApp.platform)} • {projectStatusMeta(relApp.status).label}
                      </div>
                      <div className="inline-flex items-center gap-1 text-xs text-[var(--ap-muted)] tabular mt-0.5">
                        {(relApp.review_count ?? 0) > 0 ? (
                          <>
                            <span className="font-semibold text-[var(--ap-text)]">
                              {(relApp.avg_rating ?? 0).toFixed(1).replace('.', ',')}
                            </span>
                            <Star className="w-3 h-3 fill-current text-[var(--ap-blue)]" />
                          </>
                        ) : (
                          <span>{relApp.license || 'MIT'}</span>
                        )}
                      </div>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          ) : null}
        </aside>
      </div>
    </StoreShell>
  );
}

export function ProjectDetailStoreApp(props: ProjectDetailStoreProps) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <UserAuthProvider initialUser={props.initialUser ?? null}>
          <ProjectDetailContent {...props} />
        </UserAuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
