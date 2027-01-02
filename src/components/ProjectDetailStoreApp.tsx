import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Bug,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  Github,
  Share2,
  Star,
} from 'lucide-react';
import { UiButton } from '@/components/ui/UiButton';
import { UiAccordion } from '@/components/ui/UiAccordion';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider } from '@/context/ToastContext';
import { UserAuthProvider } from '@/context/UserAuthContext';
import { StoreShell } from '@/components/StoreShell';
import { GoogleAuthButton } from '@/components/GoogleAuthButton';
import { AppIconSvg } from '@/components/AppIconSvg';
import { ScreenshotGallery } from '@/components/ScreenshotGallery';
import { AppReviewsSection } from '@/components/AppReviewsSection';
import { ShareDialog } from '@/components/ShareDialog';
import { FeedbackDialog } from '@/components/FeedbackDialog';
import { Reveal } from '@/components/Motion';
import type {
  CategoryItem,
  PlatformItem,
  Project,
  PublicUser,
  Release,
  ReviewDeviceType,
  SiteSettings,
} from '@/lib/types';
import {
  categoryLabel,
  formatBytes,
  formatDate,
  isLiveDownloadable,
  platformLabel,
  projectStatusMeta,
  releaseStatusMeta,
} from '@/lib/format';
import { renderSafeMarkdown } from '@/lib/markdown';

export interface ProjectDetailStoreProps {
  settings: SiteSettings;
  platforms?: PlatformItem[];
  categories?: CategoryItem[];
  project: Project | null;
  releases: Release[];
  relatedProjects: Project[];
  shareUrl: string;
  altStoreSourceUrl: string;
  initialUser?: PublicUser | null;
}

function CollapsibleMarkdown({
  html,
  maxHeight,
  className = 'ap-prose',
}: {
  html: string;
  maxHeight: number;
  className?: string;
}) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [canCollapse, setCanCollapse] = useState(false);
  const [fullHeight, setFullHeight] = useState<number>(0);

  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;

    const measure = () => {
      const h = el.scrollHeight;
      setFullHeight(h);
      setCanCollapse(h > maxHeight + 24);
    };

    measure();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
    return undefined;
  }, [html, maxHeight]);

  const isCollapsed = canCollapse && !expanded;

  return (
    <div>
      <div
        className="relative overflow-hidden transition-[max-height] duration-300 ease-out"
        style={{
          maxHeight: !canCollapse
            ? undefined
            : expanded
              ? `${Math.max(fullHeight + 16, maxHeight)}px`
              : `${maxHeight}px`,
        }}
      >
        <div ref={contentRef} className={className} dangerouslySetInnerHTML={{ __html: html }} />
        {isCollapsed ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-20"
            style={{
              background: 'linear-gradient(to bottom, transparent 0%, var(--ap-bg) 92%)',
            }}
          />
        ) : null}
      </div>

      {canCollapse ? (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((prev) => !prev)}
          className="mt-2.5 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--ap-blue)] hover:opacity-80 cursor-pointer transition-opacity"
        >
          <span>{expanded ? 'Thu gọn' : 'Xem toàn bộ'}</span>
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      ) : null}
    </div>
  );
}

function getInstallSteps(platform: string): { title: string; steps: string[] } {
  switch (platform) {
    case 'ios':
      return {
        title: 'Cách cài đặt trên iPhone / iPad',
        steps: [
          'Bấm nút Tải miễn phí ở trên để lưu tệp cài đặt (.ipa) về máy.',
          'Mở tệp vừa tải bằng công cụ cài đặt hỗ trợ trên iOS (như AltStore, SideStore hoặc Sideloadly) để cài lên thiết bị.',
          'Vào Cài đặt → Cài đặt chung → Quản lý VPN & Thiết bị để tin cậy nhà phát triển nếu hệ thống yêu cầu.',
        ],
      };
    case 'macos':
      return {
        title: 'Cách cài đặt trên macOS',
        steps: [
          'Bấm nút Tải miễn phí để tải gói cài đặt (.dmg hoặc .zip).',
          'Mở tệp vừa tải và kéo biểu tượng ứng dụng vào thư mục Ứng dụng (Applications).',
          'Lần đầu khởi chạy, nhấp chuột phải vào ứng dụng và chọn Mở nếu macOS hỏi xác nhận.',
        ],
      };
    case 'windows':
      return {
        title: 'Cách cài đặt trên Windows',
        steps: [
          'Bấm nút Tải miễn phí để tải tệp cài đặt (.exe hoặc .zip).',
          'Giải nén (nếu là tệp .zip) và chạy tệp cài đặt để hoàn tất.',
          'Nếu Windows SmartScreen hiện cảnh báo, chọn Thông tin thêm → Vẫn chạy.',
        ],
      };
    case 'android':
      return {
        title: 'Cách cài đặt trên Android',
        steps: [
          'Bấm nút Tải miễn phí để tải tệp cài đặt (.apk) về điện thoại.',
          'Chạm vào tệp vừa tải trong mục Tệp đã tải xuống để bắt đầu cài đặt.',
          'Cho phép cài đặt ứng dụng không xác định cho trình duyệt nếu hệ thống hỏi.',
        ],
      };
    default:
      return {
        title: 'Cách sử dụng nhanh',
        steps: [
          'Tải gói phát hành mới nhất hoặc mở kho mã nguồn GitHub của dự án.',
          'Làm theo hướng dẫn ngắn trong mục Giới thiệu hoặc tệp README của dự án.',
        ],
      };
  }
}

function ProjectDetailContent({
  settings,
  platforms = [],
  categories = [],
  project,
  releases,
  relatedProjects,
  shareUrl,
  altStoreSourceUrl,
}: ProjectDetailStoreProps) {
  const [liveRating, setLiveRating] = useState({
    average: project?.avg_rating ?? 0,
    total: project?.review_count ?? 0,
  });
  const [shareOpen, setShareOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  const handleSummaryChange = useCallback((next: { average: number; total: number }) => {
    setLiveRating(next);
  }, []);

  const activeNav = project?.platform || 'discover';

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
        platforms={platforms}
        categories={categories}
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
  const latestLive = releases.find((r) => isLiveDownloadable(r)) ?? null;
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
            {isLiveDownloadable(rel) ? (
              <UiButton
                variant="primary"
                size="sm"
                href={`/api/download/${rel.id}`}
                rel="nofollow"
                icon={<Download />}
              >
                Tải về
              </UiButton>
            ) : null}
          </div>
        </div>
      ),
    };
  });

  // CH PLAY CINEMATIC DARK HERO BANNER (Desktop/Tablet) + COMPACT 16:9 HERO (Mobile)
  const fullBleedHero = (
    <section className="relative overflow-hidden bg-[#181A1F] text-white border-b border-white/10">
      {/* MOBILE DEDICATED 16:9 COVER HEADER (clean, no overlapping text/buttons) */}
      <div className="relative aspect-video w-full overflow-hidden sm:hidden">
        {heroBgImage ? (
          <img
            src={heroBgImage}
            alt=""
            aria-hidden="true"
            className="h-full w-full object-cover"
          />
        ) : (
          <div
            aria-hidden="true"
            className="h-full w-full"
            style={{
              background:
                project.accent_gradient ||
                'linear-gradient(135deg, #061A3A 0%, #0A4D9C 52%, #0071E3 100%)',
            }}
          />
        )}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(24,26,31,0.45) 0%, rgba(24,26,31,0) 38%, rgba(24,26,31,0.65) 78%, #181A1F 100%)',
          }}
        />
        <a
          href="/"
          className="absolute top-3 left-3 inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-semibold text-white bg-black/45 backdrop-blur-md border border-white/15 active:scale-95 transition-transform"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Tất cả ứng dụng</span>
        </a>
      </div>

      {/* DESKTOP / TABLET BACKGROUND COVER IMAGE on the right with smooth Play Store fade mask */}
      <div className="pointer-events-none hidden sm:block absolute inset-0">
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

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-5 sm:py-10 lg:py-12">
        <div className="hidden sm:block lg:hidden mb-4">
          <a
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/75 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Tất cả ứng dụng</span>
          </a>
        </div>

        <div className="max-w-2xl space-y-4 sm:space-y-5 animate-page-in">
          {/* App Title + Publisher (Mobile combines Icon + Title in 1 compact row) */}
          <div className="flex items-center gap-3.5 sm:block">
            <div className="sm:hidden shrink-0">
              <AppIconSvg
                name={project.name}
                slug={project.slug}
                iconUrl={project.icon_url}
                accentGradient={project.accent_gradient}
                size="md"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-1 sm:mb-2">
                <h1 className="text-2xl sm:text-4xl lg:text-[42px] leading-[1.15] font-bold tight text-white [overflow-wrap:anywhere]">
                  {project.name}
                </h1>
                <span
                  className="px-2.5 py-0.5 rounded-full text-[11px] sm:text-xs font-semibold"
                  style={{ background: st.bg, color: st.color === 'var(--ap-green)' ? '#4ADE80' : '#FACC15' }}
                >
                  {st.label}
                </span>
              </div>
              <div className="text-[13px] sm:text-sm font-semibold text-[#60A5FA]">{settings.site_name}</div>
            </div>
          </div>

          {/* Icon (sm+) + Play Store Horizontal Spec Row (1-row 4-col compact grid on Mobile) */}
          <div className="sm:flex sm:flex-wrap sm:items-center sm:gap-5 sm:pt-1">
            <div className="hidden sm:block shrink-0">
              <AppIconSvg
                name={project.name}
                slug={project.slug}
                iconUrl={project.icon_url}
                accentGradient={project.accent_gradient}
                size="md"
              />
            </div>

            <div className="grid grid-cols-4 divide-x divide-white/15 text-center sm:text-left sm:flex sm:flex-wrap sm:items-center">
              <a href="#reviews" className="pr-2 sm:pr-4 hover:opacity-85 transition-opacity">
                <div className="inline-flex items-center justify-center sm:justify-start gap-1 text-[13px] sm:text-sm font-bold tabular text-white">
                  <span>
                    {liveRating.total > 0 ? liveRating.average.toFixed(1).replace('.', ',') : 'Mới'}
                  </span>
                  <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-current text-[#60A5FA]" />
                </div>
                <div className="text-[10px] sm:text-[11px] text-white/65 tabular mt-0.5 truncate">
                  {liveRating.total > 0
                    ? `${liveRating.total.toLocaleString('vi-VN')} đánh giá`
                    : 'Đánh giá'}
                </div>
              </a>

              <div className="px-2 sm:px-4">
                <div className="text-[13px] sm:text-sm font-bold tabular text-white">
                  {totalDownloads.toLocaleString('vi-VN')}
                </div>
                <div className="text-[10px] sm:text-[11px] text-white/65 mt-0.5 truncate">Lượt tải</div>
              </div>

              <div className="px-2 sm:px-4">
                <div className="text-[13px] sm:text-sm font-bold tabular text-white truncate">
                  {latestLive && latestLive.file_size_bytes > 0
                    ? formatBytes(latestLive.file_size_bytes)
                    : latestRelease
                      ? `v${latestRelease.version}`
                      : '—'}
                </div>
                <div className="text-[10px] sm:text-[11px] text-white/65 mt-0.5 truncate">
                  {latestLive && latestLive.file_size_bytes > 0 ? 'Dung lượng' : 'Phiên bản'}
                </div>
              </div>

              <div className="pl-2 sm:pl-4">
                <div className="text-[13px] sm:text-sm font-bold text-white truncate">
                  {platformLabel(project.platform, platforms)}
                </div>
                <div className="text-[10px] sm:text-[11px] text-white/65 mt-0.5 truncate">
                  {latestRelease ? `v${latestRelease.version}` : 'Nền tảng'}
                </div>
              </div>
            </div>
          </div>

          {/* CTA Buttons Row: Full-width primary + balanced secondary row on Mobile */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 sm:gap-3 pt-0.5 sm:pt-1">
            {latestLive ? (
              <a
                href={`/api/download/${latestLive.id}`}
                rel="nofollow"
                className="font-display w-full sm:w-auto h-11 px-6 rounded-xl inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#0071E3] hover:bg-[#0066CC] active:scale-[0.98] transition-all shadow-lg"
              >
                <Download className="w-4 h-4" />
                <span>Tải miễn phí v{latestLive.version}</span>
              </a>
            ) : (
              <span className="font-display w-full sm:w-auto h-11 px-6 rounded-xl inline-flex items-center justify-center text-sm font-semibold text-white/80 bg-white/10 border border-white/15">
                Đang phát triển • Sắp ra mắt
              </span>
            )}

            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5 sm:gap-3">
              {project.repo_url ? (
                <a
                  href={project.repo_url}
                  target="_blank"
                  rel="noreferrer"
                  className="font-display h-10 sm:h-11 px-4 sm:px-5 rounded-xl inline-flex items-center justify-center gap-2 text-[13px] sm:text-sm font-semibold text-white bg-white/10 hover:bg-white/18 border border-white/15 active:scale-[0.98] transition-all"
                >
                  <Github className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">Mã nguồn</span>
                  <span>GitHub</span>
                </a>
              ) : null}

              <button
                type="button"
                onClick={() => setShareOpen(true)}
                className={`font-display h-10 sm:h-11 px-3.5 rounded-xl inline-flex items-center justify-center gap-1.5 text-[13px] sm:text-sm font-semibold text-[#60A5FA] bg-white/6 sm:bg-transparent border border-white/10 sm:border-transparent hover:bg-white/12 cursor-pointer transition-colors ${
                  !project.repo_url ? 'col-span-2' : ''
                }`}
              >
                <Share2 className="w-4 h-4 shrink-0" />
                <span>Chia sẻ</span>
              </button>
            </div>
          </div>

          <p className="hidden sm:block text-sm leading-relaxed text-white/75 max-w-xl [overflow-wrap:anywhere]">
            {project.tagline}
          </p>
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
      platforms={platforms}
      categories={categories}
      activeCategory={project.category_slug || 'all'}
      topBar={topBar}
      fullBleedTop={fullBleedHero}
    >
      {/* CH PLAY 2-COLUMN BODY (Images 5 & 6) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* LEFT MAIN COLUMN (8 cols) */}
        <div className="lg:col-span-8 min-w-0 space-y-8">
          {/* 1. HORIZONTAL SCREENSHOT GALLERY + LIGHTBOX (Image 5) */}
          <ScreenshotGallery project={project} />

          {/* 2. ABOUT THIS APP */}
          <Reveal>
            <section className="space-y-4">
              <h2 className="text-xl sm:text-2xl font-bold tight">Giới thiệu về ứng dụng này</h2>

              {project.description_md ? (
                <CollapsibleMarkdown
                  html={renderSafeMarkdown(project.description_md)}
                  maxHeight={260}
                />
              ) : (
                <p className="text-sm leading-relaxed text-[var(--ap-muted)] [overflow-wrap:anywhere]">
                  {project.tagline}
                </p>
              )}

              {project.tags.length > 0 ? (
                <div className="flex flex-wrap gap-2 pt-2">
                  {project.tags.map((tag) => (
                    <span
                      key={tag}
                      className="max-w-full truncate px-3.5 py-1 rounded-full text-[13px] font-medium border border-[var(--ap-border)] bg-[var(--ap-bg-alt)] text-[var(--ap-text)]"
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
                <CollapsibleMarkdown
                  html={renderSafeMarkdown(latestRelease.changelog_md)}
                  maxHeight={180}
                  className="ap-prose text-sm sm:text-[15px]"
                />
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

        {/* RIGHT SIDEBAR COLUMN (4 cols — Flat App Info + Quick Install Guide + Related Apps) */}
        <aside className="lg:col-span-4 space-y-7 lg:sticky lg:top-20">
          {/* Flat App Specifications List */}
          <section aria-label="Thông tin ứng dụng" className="space-y-3">
            <h3 className="text-base font-bold tight text-[var(--ap-text)]">Thông tin ứng dụng</h3>

            <dl className="divide-y divide-[var(--ap-border)] border-y border-[var(--ap-border)] text-[13px]">
              <div className="py-2.5 flex items-center justify-between gap-3">
                <dt className="text-[var(--ap-muted)] shrink-0">Nhà phát triển</dt>
                <dd className="font-semibold text-[var(--ap-text)] text-right [overflow-wrap:anywhere]">
                  {settings.site_name}
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <dt className="text-[var(--ap-muted)] shrink-0">Thể loại</dt>
                <dd className="font-semibold text-right [overflow-wrap:anywhere]">
                  <a
                    href={`/?category=${encodeURIComponent(project.category_slug || 'utilities')}`}
                    className="text-[var(--ap-blue)] hover:opacity-80 transition-opacity"
                  >
                    {categoryLabel(project.category_slug || 'utilities', categories)}
                  </a>
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <dt className="text-[var(--ap-muted)] shrink-0">Phiên bản</dt>
                <dd className="font-semibold tabular text-[var(--ap-text)] text-right [overflow-wrap:anywhere]">
                  {latestLive
                    ? `v${latestLive.version}`
                    : latestRelease
                      ? `v${latestRelease.version}`
                      : 'Đang cập nhật'}
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <dt className="text-[var(--ap-muted)] shrink-0">Cập nhật</dt>
                <dd className="font-semibold tabular text-[var(--ap-text)] text-right">
                  {formatDate(latestLive?.released_at || latestRelease?.released_at || project.updated_at)}
                </dd>
              </div>
              {latestLive && latestLive.file_size_bytes > 0 ? (
                <div className="py-2.5 flex items-center justify-between gap-3">
                  <dt className="text-[var(--ap-muted)] shrink-0">Dung lượng</dt>
                  <dd className="font-semibold tabular text-[var(--ap-text)] text-right">
                    {formatBytes(latestLive.file_size_bytes)}
                  </dd>
                </div>
              ) : null}
              <div className="py-2.5 flex items-center justify-between gap-3">
                <dt className="text-[var(--ap-muted)] shrink-0">Nền tảng</dt>
                <dd className="font-semibold text-[var(--ap-text)] text-right">
                  <a
                    href={`/?platform=${encodeURIComponent(project.platform)}`}
                    className="hover:text-[var(--ap-blue)] transition-colors"
                  >
                    {platformLabel(project.platform, platforms)}
                  </a>
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <dt className="text-[var(--ap-muted)] shrink-0">Giấy phép</dt>
                <dd className="font-semibold text-[var(--ap-text)] text-right [overflow-wrap:anywhere]">
                  {project.license || 'MIT'}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-[13px] font-semibold">
              {project.repo_url ? (
                <a
                  href={project.repo_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-[var(--ap-blue)] hover:opacity-80 transition-opacity"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Mã nguồn</span>
                </a>
              ) : null}
              <button
                type="button"
                onClick={() => setFeedbackOpen(true)}
                className="inline-flex items-center gap-1.5 text-[var(--ap-muted)] hover:text-[var(--ap-blue)] cursor-pointer transition-colors"
              >
                <Bug className="w-3.5 h-3.5" />
                <span>Báo lỗi / Góp ý</span>
              </button>
            </div>
          </section>

          {/* Collapsible Quick Install Guide */}
          <section aria-label="Hướng dẫn cài đặt">
            <UiAccordion
              items={[
                {
                  value: 'install-guide',
                  trigger: (
                    <span className="inline-flex items-center gap-2 text-sm font-bold text-[var(--ap-text)]">
                      <BookOpen className="w-4 h-4 text-[var(--ap-blue)] shrink-0" />
                      <span>Hướng dẫn cài đặt</span>
                    </span>
                  ),
                  content: (() => {
                    const guide = getInstallSteps(project.platform);
                    return (
                      <div className="space-y-2.5 pt-1 text-[13px] text-[var(--ap-muted)]">
                        <div className="font-semibold text-[var(--ap-text)]">{guide.title}</div>
                        <ol className="list-decimal pl-4 space-y-1.5 leading-relaxed">
                          {guide.steps.map((step, i) => (
                            <li key={i}>{step}</li>
                          ))}
                        </ol>
                      </div>
                    );
                  })(),
                },
              ]}
            />
          </section>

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
                        {platformLabel(relApp.platform, platforms)} • {categoryLabel(relApp.category_slug || 'utilities', categories)}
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

      <ShareDialog
        open={shareOpen}
        onOpenChange={setShareOpen}
        project={project}
        shareUrl={shareUrl}
        siteName={settings.site_name}
      />

      <FeedbackDialog
        open={feedbackOpen}
        onOpenChange={setFeedbackOpen}
        project={project}
      />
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
