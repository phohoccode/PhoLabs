import { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Laptop,
  Monitor,
  Search,
  Smartphone,
  Sparkles,
  Terminal,
  Trophy,
} from 'lucide-react';
import { UiButton } from '@/components/ui/UiButton';
import { UiInput } from '@/components/ui/UiInput';
import { UiTabs, type UiTabOption } from '@/components/ui/UiTabs';
import { UiAccordion } from '@/components/ui/UiAccordion';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider, useToast } from '@/context/ToastContext';
import { StoreShell, type StoreNavKey } from '@/components/StoreShell';
import { AppIconSvg } from '@/components/AppIconSvg';
import { AppPreview16x9 } from '@/components/AppPreview16x9';
import type { Project, ReleaseWithProject, SiteSettings } from '@/lib/types';
import {
  formatBytes,
  formatDate,
  platformLabel,
  projectStatusMeta,
  releaseStatusMeta,
} from '@/lib/format';
import { renderSafeMarkdown } from '@/lib/markdown';

export interface PlayStoreAppProps {
  settings: SiteSettings;
  projects: Project[];
  releases: ReleaseWithProject[];
  totalProjects: number;
  totalDownloads: number;
  altStoreSourceUrl: string;
}

type PlatformFilter = 'all' | 'ios' | 'macos' | 'windows' | 'web-cli';
type ReleaseStatusFilter = 'all' | 'live' | 'plan';

const DEVICE_CHIPS: { id: PlatformFilter; label: string; icon?: typeof Smartphone }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'ios', label: 'iPhone / iOS', icon: Smartphone },
  { id: 'macos', label: 'macOS', icon: Laptop },
  { id: 'windows', label: 'Windows', icon: Monitor },
  { id: 'web-cli', label: 'Web / CLI', icon: Terminal },
];

const RELEASE_STATUS_TABS: readonly UiTabOption<ReleaseStatusFilter>[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'live', label: 'Sẵn sàng' },
  { value: 'plan', label: 'Sắp ra mắt' },
];

function PlayStoreContent({
  settings,
  projects,
  releases,
  totalProjects,
  totalDownloads,
  altStoreSourceUrl,
}: PlayStoreAppProps) {
  const { showToast } = useToast();

  const [platform, setPlatform] = useState<PlatformFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [releaseStatus, setReleaseStatus] = useState<ReleaseStatusFilter>('all');
  const [bannerIdx, setBannerIdx] = useState(0);
  const [activeNav, setActiveNav] = useState<StoreNavKey>('discover');

  // Read optional ?platform= query when navigating from a project detail sidebar
  useEffect(() => {
    try {
      const qs = new URLSearchParams(window.location.search).get('platform');
      if (qs === 'ios' || qs === 'macos' || qs === 'windows' || qs === 'web-cli') {
        setPlatform(qs);
        setActiveNav(qs);
      }
    } catch {
      // ignore
    }
  }, []);

  const featuredApps = useMemo(() => {
    const picked = projects.filter((p) => p.featured_in_hero);
    return (picked.length > 0 ? picked : projects).slice(0, 5);
  }, [projects]);

  const activeBanner = featuredApps[bannerIdx % Math.max(1, featuredApps.length)] ?? null;
  const projectById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      const matchPlatform =
        platform === 'all' ||
        (platform === 'web-cli'
          ? p.platform === 'web' || p.platform === 'cli' || p.platform === 'lib'
          : p.platform === platform);
      if (!matchPlatform) return false;
      if (!q) return true;
      const hay = [p.name, p.tagline, p.platform, platformLabel(p.platform), ...p.tags]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [projects, platform, searchQuery]);

  // Top Free Charts ordered by download count (then sort_order)
  const topCharts = useMemo(() => {
    return [...filteredProjects]
      .sort((a, b) => (b.total_downloads ?? 0) - (a.total_downloads ?? 0) || a.sort_order - b.sort_order)
      .slice(0, 6);
  }, [filteredProjects]);

  const filteredReleases = useMemo(() => {
    if (releaseStatus === 'all') return releases;
    return releases.filter((r) => r.status === releaseStatus);
  }, [releases, releaseStatus]);

  const handleSidebarNav = (nav: StoreNavKey) => {
    setActiveNav(nav);
    if (nav === 'updates') {
      document.getElementById('releases')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (nav === 'discover') {
      setPlatform('all');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setPlatform(nav);
    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSelectPlatformChip = (next: PlatformFilter) => {
    setPlatform(next);
    setActiveNav(next === 'all' ? 'discover' : next);
  };

  const copyText = (value: string, title: string, desc?: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    showToast(title, desc);
  };

  const bannerLive =
    activeBanner?.latest_release?.status === 'live' && activeBanner.latest_release.r2_key
      ? activeBanner.latest_release
      : null;

  // Sticky CH Play Search + Device Filter Chips top bar
  const topBar = (
    <div className="sticky top-13 lg:top-0 z-20 glass-bar border-b border-[var(--ap-border)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="w-full md:max-w-sm">
          <UiInput
            value={searchQuery}
            onValueChange={setSearchQuery}
            placeholder="Tìm ứng dụng, tính năng, nền tảng…"
            aria-label="Tìm kiếm ứng dụng"
            start={<Search />}
            className="w-full !rounded-full"
          />
        </div>

        {/* CH Play Device Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {DEVICE_CHIPS.map(({ id, label, icon: Icon }) => {
            const active = platform === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelectPlatformChip(id)}
                className={`h-8 px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors border ${
                  active
                    ? 'border-[#0071E3] bg-[var(--ap-blue-soft)] text-[var(--ap-blue)] dark:border-[#2997FF]'
                    : 'border-[var(--ap-border)] bg-[var(--ap-card-strong)] text-[var(--ap-muted)] hover:text-[var(--ap-text)] hover:border-[var(--ap-border-strong)]'
                }`}
              >
                {Icon ? <Icon className="w-3.5 h-3.5 shrink-0" /> : null}
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  const releaseAccordionItems = filteredReleases.map((rel) => {
    const isLive = rel.status === 'live';
    const st = releaseStatusMeta(rel.status);
    const proj = projectById.get(rel.project_id);

    return {
      value: String(rel.id),
      trigger: (
        <div className="flex items-center gap-3 min-w-0">
          <AppIconSvg
            name={rel.project_name}
            slug={rel.project_slug}
            iconUrl={proj?.icon_url || ''}
            accentGradient={proj?.accent_gradient || ''}
            size="sm"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-[var(--ap-text)]">{rel.project_name}</span>
              <span className="text-xs font-mono tabular px-2 py-0.5 rounded-md bg-[var(--ap-card)] text-[var(--ap-text)]">
                v{rel.version}
              </span>
              <span
                className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                style={{ background: st.bg, color: st.color }}
              >
                {st.label}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] mt-0.5 tabular text-[var(--ap-muted)]">
              <span>{platformLabel(rel.project_platform)}</span>
              <span>• {formatDate(rel.released_at)}</span>
              {rel.file_size_bytes > 0 ? <span>• {formatBytes(rel.file_size_bytes)}</span> : null}
              {isLive ? <span>• {rel.download_count.toLocaleString('vi-VN')} lượt tải</span> : null}
            </div>
          </div>
        </div>
      ),
      content: (
        <div className="space-y-3 pt-1">
          {rel.changelog_md ? (
            <div
              className="ap-prose text-xs"
              dangerouslySetInnerHTML={{ __html: renderSafeMarkdown(rel.changelog_md) }}
            />
          ) : (
            <p className="text-xs text-[var(--ap-muted)]">
              Phiên bản {rel.project_name} v{rel.version}.
            </p>
          )}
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
            {isLive && rel.sha256 ? (
              <UiButton
                variant="outline"
                size="sm"
                icon={<Copy />}
                onClick={() =>
                  copyText(rel.sha256, 'Đã sao chép SHA-256', `${rel.sha256.slice(0, 20)}…`)
                }
              >
                SHA-256
              </UiButton>
            ) : null}
            <UiButton variant="ghost" size="sm" href={`/projects/${rel.project_slug}`}>
              Xem ứng dụng
            </UiButton>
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
      onSelectNav={handleSidebarNav}
      topBar={topBar}
    >
      {/* 1. CH PLAY FEATURE HERO BANNER */}
      {activeBanner && !searchQuery.trim() && platform === 'all' ? (
        <section
          aria-label="Ứng dụng nổi bật"
          className="mb-8 rounded-[24px] overflow-hidden border border-[var(--ap-border)] bg-[var(--ap-card-strong)] shadow-[var(--ap-shadow)]"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            {/* Left Details */}
            <div className="lg:col-span-7 p-5 sm:p-7 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--ap-blue-soft)] text-[var(--ap-blue)]">
                    <Sparkles className="w-3 h-3" />
                    <span>Đề xuất nổi bật</span>
                  </span>
                  <span className="text-[11px] font-medium tabular text-[var(--ap-muted)]">
                    {totalProjects} ứng dụng miễn phí • {totalDownloads.toLocaleString('vi-VN')} lượt tải
                  </span>
                </div>

                <div className="flex items-center gap-3.5 mb-3">
                  <a href={`/projects/${activeBanner.slug}`} className="shrink-0">
                    <AppIconSvg
                      name={activeBanner.name}
                      slug={activeBanner.slug}
                      iconUrl={activeBanner.icon_url}
                      accentGradient={activeBanner.accent_gradient}
                      size="md"
                    />
                  </a>
                  <div className="min-w-0">
                    <h1 className="text-xl sm:text-2xl font-bold tight truncate">
                      <a
                        href={`/projects/${activeBanner.slug}`}
                        className="hover:opacity-80 transition-opacity text-[var(--ap-text)]"
                      >
                        {activeBanner.name}
                      </a>
                    </h1>
                    <div className="flex flex-wrap items-center gap-2 text-xs mt-0.5 text-[var(--ap-muted)] tabular">
                      <span
                        className="font-semibold"
                        style={{ color: projectStatusMeta(activeBanner.status).color }}
                      >
                        {projectStatusMeta(activeBanner.status).label}
                      </span>
                      <span>• {platformLabel(activeBanner.platform)}</span>
                      {activeBanner.latest_release ? (
                        <span className="font-mono">• v{activeBanner.latest_release.version}</span>
                      ) : null}
                      {bannerLive && bannerLive.file_size_bytes > 0 ? (
                        <span>• {formatBytes(bannerLive.file_size_bytes)}</span>
                      ) : null}
                    </div>
                  </div>
                </div>

                <p className="text-xs sm:text-sm leading-relaxed text-[var(--ap-muted)] line-clamp-2 max-w-xl">
                  {activeBanner.tagline}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  {bannerLive ? (
                    <UiButton
                      variant="primary"
                      size="md"
                      href={`/api/download/${bannerLive.id}`}
                      icon={<Download />}
                    >
                      Tải về v{bannerLive.version}
                    </UiButton>
                  ) : (
                    <UiButton variant="primary" size="md" href={`/projects/${activeBanner.slug}`}>
                      Xem chi tiết
                    </UiButton>
                  )}

                  {bannerLive ? (
                    <UiButton variant="outline" size="md" href={`/projects/${activeBanner.slug}`}>
                      Chi tiết
                    </UiButton>
                  ) : null}
                </div>

                {featuredApps.length > 1 ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="Ứng dụng nổi bật trước"
                      onClick={() =>
                        setBannerIdx((i) => (i - 1 + featuredApps.length) % featuredApps.length)
                      }
                      className="w-7 h-7 rounded-full flex items-center justify-center border border-[var(--ap-border)] bg-[var(--ap-card)] text-[var(--ap-text)] hover:border-[var(--ap-border-strong)] cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <div className="flex items-center gap-1 px-1">
                      {featuredApps.map((item, idx) => (
                        <button
                          key={item.id}
                          type="button"
                          aria-label={`Xem ${item.name}`}
                          onClick={() => setBannerIdx(idx)}
                          className={`h-1.5 rounded-full cursor-pointer transition-all ${
                            idx === bannerIdx % featuredApps.length
                              ? 'w-5 bg-[var(--ap-blue)]'
                              : 'w-1.5 bg-[var(--ap-border-strong)]'
                          }`}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      aria-label="Ứng dụng nổi bật tiếp theo"
                      onClick={() => setBannerIdx((i) => (i + 1) % featuredApps.length)}
                      className="w-7 h-7 rounded-full flex items-center justify-center border border-[var(--ap-border)] bg-[var(--ap-card)] text-[var(--ap-text)] hover:border-[var(--ap-border-strong)] cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                ) : null}
              </div>
            </div>

            {/* Right 16:9 Visual Banner */}
            <a
              href={`/projects/${activeBanner.slug}`}
              className="group lg:col-span-5 block border-t lg:border-t-0 lg:border-l border-[var(--ap-border)]"
            >
              <AppPreview16x9
                project={activeBanner}
                showBadge={false}
                className="h-full min-h-[190px]"
              />
            </a>
          </div>
        </section>
      ) : null}

      {/* 2. CH PLAY 16:9 POSTER APP GRID */}
      <section id="catalog" className="scroll-mt-24">
        <div className="flex items-end justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold tight">
              {platform === 'all'
                ? 'Ứng dụng miễn phí & mã nguồn mở'
                : `Ứng dụng cho ${DEVICE_CHIPS.find((c) => c.id === platform)?.label ?? platform}`}
            </h2>
            <p className="text-xs text-[var(--ap-muted)] mt-0.5">
              Không quảng cáo • Tôn trọng quyền riêng tư • Tải miễn phí trực tiếp
            </p>
          </div>
          <span className="text-xs font-medium tabular text-[var(--ap-muted)] shrink-0">
            {filteredProjects.length} kết quả
          </span>
        </div>

        {filteredProjects.length === 0 ? (
          <div className="rounded-2xl p-10 text-center text-xs border border-[var(--ap-border)] bg-[var(--ap-card)] text-[var(--ap-muted)]">
            Không tìm thấy ứng dụng nào khớp với bộ lọc hiện tại.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredProjects.map((project) => {
              const liveRel =
                project.latest_release?.status === 'live' && project.latest_release.r2_key
                  ? project.latest_release
                  : null;
              const st = projectStatusMeta(project.status);

              return (
                <article
                  key={project.id}
                  className="play-card group overflow-hidden flex flex-col"
                >
                  {/* Top 16:9 Preview Banner */}
                  <a href={`/projects/${project.slug}`} className="block">
                    <AppPreview16x9 project={project} />
                  </a>

                  {/* Bottom CH Play App Info Row */}
                  <div className="p-4 flex flex-col gap-3 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <a href={`/projects/${project.slug}`} className="shrink-0">
                          <AppIconSvg
                            name={project.name}
                            slug={project.slug}
                            iconUrl={project.icon_url}
                            accentGradient={project.accent_gradient}
                            size="sm"
                          />
                        </a>
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold tight truncate">
                            <a
                              href={`/projects/${project.slug}`}
                              className="hover:opacity-75 transition-opacity text-[var(--ap-text)]"
                            >
                              {project.name}
                            </a>
                          </h3>
                          <div className="flex items-center gap-1.5 text-[11px] text-[var(--ap-muted)] mt-0.5 tabular">
                            <span>{platformLabel(project.platform)}</span>
                            <span>•</span>
                            <span style={{ color: st.color }} className="font-semibold">
                              {st.label}
                            </span>
                            {liveRel && liveRel.file_size_bytes > 0 ? (
                              <>
                                <span>•</span>
                                <span>{formatBytes(liveRel.file_size_bytes)}</span>
                              </>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {liveRel ? (
                          <UiButton
                            variant="primary"
                            size="sm"
                            href={`/api/download/${liveRel.id}`}
                          >
                            Tải về
                          </UiButton>
                        ) : (
                          <UiButton variant="soft" size="sm" href={`/projects/${project.slug}`}>
                            Chi tiết
                          </UiButton>
                        )}
                      </div>
                    </div>

                    <p className="text-xs leading-relaxed text-[var(--ap-muted)] line-clamp-2 flex-1">
                      {project.tagline}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[var(--ap-border)] text-[11px] tabular text-[var(--ap-muted)]">
                      <span className="truncate font-mono">
                        {project.latest_release
                          ? `v${project.latest_release.version}`
                          : project.license || 'MIT'}
                        {liveRel ? ` • ${(project.total_downloads ?? 0).toLocaleString('vi-VN')} lượt tải` : ''}
                      </span>
                      <a
                        href={`/projects/${project.slug}`}
                        className="font-semibold text-[var(--ap-blue)] hover:opacity-75 shrink-0"
                      >
                        Xem ›
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. CH PLAY TOP FREE CHARTS */}
      {topCharts.length > 0 ? (
        <section className="mt-10" aria-label="Bảng xếp hạng miễn phí">
          <div className="flex items-center gap-2 mb-3.5">
            <Trophy className="w-4 h-4 text-[var(--ap-blue)]" />
            <h2 className="text-lg font-bold tight">Bảng xếp hạng miễn phí</h2>
          </div>

          <div className="rounded-[20px] border border-[var(--ap-border)] bg-[var(--ap-card-strong)] divide-y divide-[var(--ap-border)]">
            {topCharts.map((app, index) => {
              const liveRel =
                app.latest_release?.status === 'live' && app.latest_release.r2_key
                  ? app.latest_release
                  : null;
              return (
                <div
                  key={app.id}
                  className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3 hover:bg-[var(--ap-card)]/55 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="w-5 text-center text-sm font-bold tabular text-[var(--ap-muted)] shrink-0">
                      {index + 1}
                    </span>
                    <a href={`/projects/${app.slug}`} className="shrink-0">
                      <AppIconSvg
                        name={app.name}
                        slug={app.slug}
                        iconUrl={app.icon_url}
                        accentGradient={app.accent_gradient}
                        size="sm"
                      />
                    </a>
                    <div className="min-w-0">
                      <a
                        href={`/projects/${app.slug}`}
                        className="text-sm font-bold tight hover:opacity-75 text-[var(--ap-text)] block truncate"
                      >
                        {app.name}
                      </a>
                      <div className="text-[11px] text-[var(--ap-muted)] truncate tabular">
                        {platformLabel(app.platform)}
                        {app.latest_release ? ` • v${app.latest_release.version}` : ''}
                        {liveRel && liveRel.file_size_bytes > 0
                          ? ` • ${formatBytes(liveRel.file_size_bytes)}`
                          : ''}
                        {liveRel
                          ? ` • ${(app.total_downloads ?? 0).toLocaleString('vi-VN')} lượt tải`
                          : ' • Sắp ra mắt'}
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {liveRel ? (
                      <UiButton
                        variant="soft"
                        size="sm"
                        href={`/api/download/${liveRel.id}`}
                        icon={<Download />}
                      >
                        Tải
                      </UiButton>
                    ) : (
                      <UiButton variant="ghost" size="sm" href={`/projects/${app.slug}`}>
                        Xem ›
                      </UiButton>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* 4. RECENT RELEASES & CHANGELOGS */}
      <section id="releases" className="mt-10 scroll-mt-24">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold tight">Phiên bản mới nhất</h2>
            <p className="text-xs text-[var(--ap-muted)] mt-0.5">
              Bấm vào từng bản phát hành để xem ghi chú cập nhật và sao chép mã SHA-256.
            </p>
          </div>

          <UiTabs
            aria-label="Lọc trạng thái phiên bản"
            size="sm"
            value={releaseStatus}
            onValueChange={setReleaseStatus}
            options={RELEASE_STATUS_TABS}
          />
        </div>

        {releaseAccordionItems.length === 0 ? (
          <div className="rounded-2xl p-8 text-center text-xs border border-[var(--ap-border)] bg-[var(--ap-card)] text-[var(--ap-muted)]">
            Chưa có phiên bản nào trong mục này.
          </div>
        ) : (
          <UiAccordion items={releaseAccordionItems} />
        )}
      </section>
    </StoreShell>
  );
}

export function PlayStoreApp(props: PlayStoreAppProps) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <PlayStoreContent {...props} />
      </ToastProvider>
    </ThemeProvider>
  );
}
