import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import {
  Download,
  Laptop,
  Monitor,
  Search,
  Smartphone,
  Star,
  Terminal,
  X,
} from 'lucide-react';
import { UiButton } from '@/components/ui/UiButton';
import { UiInput } from '@/components/ui/UiInput';
import { UiTabs, type UiTabOption } from '@/components/ui/UiTabs';
import { UiAccordion } from '@/components/ui/UiAccordion';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider } from '@/context/ToastContext';
import { UserAuthProvider } from '@/context/UserAuthContext';
import { StoreShell, type StoreNavKey } from '@/components/StoreShell';
import { GoogleAuthButton } from '@/components/GoogleAuthButton';
import { AppIconSvg } from '@/components/AppIconSvg';
import { AppPreview16x9 } from '@/components/AppPreview16x9';
import { Reveal } from '@/components/Motion';
import type { Project, PublicUser, ReleaseWithProject, SiteSettings } from '@/lib/types';
import {
  formatBytes,
  formatDate,
  isLiveDownloadable,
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
  initialUser?: PublicUser | null;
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
  altStoreSourceUrl,
}: PlayStoreAppProps) {
  const [platform, setPlatform] = useState<PlatformFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [releaseStatus, setReleaseStatus] = useState<ReleaseStatusFilter>('all');
  const [activeNav, setActiveNav] = useState<StoreNavKey>('discover');

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get('tab');
      const qs = params.get('platform');
      const q = params.get('q');
      if (q) {
        setSearchQuery(q);
      }
      if (tab === 'updates' || window.location.hash === '#releases') {
        setActiveNav('updates');
      } else if (qs === 'ios' || qs === 'macos' || qs === 'windows' || qs === 'web-cli') {
        setPlatform(qs);
        setActiveNav(qs);
      }
    } catch {
      // ignore
    }
  }, []);

  const isUpdatesView = activeNav === 'updates';
  const projectById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const topDownloaded = useMemo(() => {
    return [...projects]
      .sort((a, b) => (b.total_downloads ?? 0) - (a.total_downloads ?? 0) || a.sort_order - b.sort_order)
      .slice(0, 6);
  }, [projects]);

  const topRated = useMemo(() => {
    return [...projects]
      .sort(
        (a, b) =>
          (b.avg_rating ?? 0) - (a.avg_rating ?? 0) ||
          (b.review_count ?? 0) - (a.review_count ?? 0) ||
          a.sort_order - b.sort_order
      )
      .slice(0, 6);
  }, [projects]);

  const showDiscoverHighlights =
    !isUpdatesView &&
    platform === 'all' &&
    !searchQuery.trim() &&
    projects.length > 0;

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

  const filteredReleases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return releases.filter((r) => {
      if (releaseStatus !== 'all' && r.status !== releaseStatus) return false;
      if (!q) return true;
      const hay = [r.project_name, r.version, r.changelog_md, platformLabel(r.project_platform)]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [releases, releaseStatus, searchQuery]);

  const handleSidebarNav = (nav: StoreNavKey) => {
    setActiveNav(nav);
    if (nav === 'updates') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (nav === 'discover') {
      setPlatform('all');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setPlatform(nav);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectPlatformChip = (next: PlatformFilter) => {
    setPlatform(next);
    setActiveNav(next === 'all' ? 'discover' : next);
  };

  const activePlatformLabel = DEVICE_CHIPS.find((c) => c.id === platform)?.label;

  // Sticky Header: Desktop has Search + active filter pill + Google Account.
  // Mobile (< lg) shows compact platform chips when browsing Discover.
  const topBar = (
    <div className="sticky top-13 lg:top-0 z-20 glass-bar border-b border-[var(--ap-border)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <div className="w-full max-w-md">
              <UiInput
                value={searchQuery}
                onValueChange={setSearchQuery}
                placeholder={
                  isUpdatesView
                    ? 'Tìm phiên bản, ứng dụng, ghi chú cập nhật…'
                    : 'Tìm ứng dụng, tính năng, nền tảng…'
                }
                aria-label="Tìm kiếm"
                start={<Search />}
                className="w-full !rounded-full"
              />
            </div>

            {!isUpdatesView && platform !== 'all' ? (
              <button
                type="button"
                onClick={() => handleSelectPlatformChip('all')}
                className="hidden lg:inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-semibold bg-[var(--ap-blue-soft)] text-[var(--ap-blue)] hover:opacity-85 cursor-pointer transition-opacity shrink-0"
              >
                <span>{activePlatformLabel}</span>
                <X className="w-3.5 h-3.5" />
              </button>
            ) : null}
          </div>

          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            <GoogleAuthButton />
          </div>
        </div>

        {/* Mobile-only platform chips in Discover view */}
        {!isUpdatesView ? (
          <div className="flex lg:hidden items-center gap-1.5 overflow-x-auto no-scrollbar">
            {DEVICE_CHIPS.map(({ id, label, icon: Icon }) => {
              const active = platform === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelectPlatformChip(id)}
                  className={`h-8.5 px-3 rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors border ${
                    active
                      ? 'border-[#0071E3] bg-[var(--ap-blue-soft)] text-[var(--ap-blue)] dark:border-[#2997FF]'
                      : 'border-[var(--ap-border)] bg-[var(--ap-card-strong)] text-[var(--ap-muted)]'
                  }`}
                >
                  {Icon ? <Icon className="w-3.5 h-3.5 shrink-0" /> : null}
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        ) : null}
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
              <span className="text-[15px] font-bold text-[var(--ap-text)]">{rel.project_name}</span>
              <span className="text-xs font-mono tabular px-2 py-0.5 rounded-md bg-[var(--ap-card)] text-[var(--ap-text)]">
                v{rel.version}
              </span>
              <span
                className="text-xs font-semibold px-2.5 py-0.5 rounded-full"
                style={{ background: st.bg, color: st.color }}
              >
                {st.label}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[13px] mt-0.5 tabular text-[var(--ap-muted)]">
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
              className="ap-prose text-sm"
              dangerouslySetInnerHTML={{ __html: renderSafeMarkdown(rel.changelog_md) }}
            />
          ) : (
            <p className="text-sm text-[var(--ap-muted)]">
              Phiên bản {rel.project_name} v{rel.version}.
            </p>
          )}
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
      {!isUpdatesView ? (
        /* DISCOVER / PLATFORM CATALOG VIEW */
        <section key={`catalog-${platform}`} id="catalog" className="animate-banner-swap">
          <div className="flex items-baseline justify-between gap-3 mb-4">
            <h1 className="text-xl sm:text-2xl font-bold tight leading-snug">
              {platform === 'all'
                ? 'Ứng dụng miễn phí & mã nguồn mở'
                : `Ứng dụng cho ${activePlatformLabel ?? platform}`}
            </h1>
            <span className="text-[13px] font-medium tabular text-[var(--ap-muted)] shrink-0">
              {filteredProjects.length} kết quả
            </span>
          </div>

          {filteredProjects.length === 0 ? (
            <div className="border-y border-[var(--ap-border)] py-12 text-center space-y-2">
              <div className="text-sm font-semibold text-[var(--ap-text)]">
                Không tìm thấy ứng dụng phù hợp
              </div>
              <p className="text-xs text-[var(--ap-muted)]">
                Thử đổi bộ lọc trạng thái, nền tảng hoặc từ khóa tìm kiếm khác.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredProjects.map((project, idx) => {
                const liveRel = isLiveDownloadable(project.latest_release)
                  ? project.latest_release!
                  : null;
                const st = projectStatusMeta(project.status);

                return (
                  <article
                    key={project.id}
                    style={{ '--stagger-i': idx } as CSSProperties}
                    className="flat-app-card animate-stagger group flex flex-col"
                  >
                    {/* Top 16:9 Preview Banner */}
                    <a
                      href={`/projects/${project.slug}`}
                      className="block border-b border-[var(--ap-border)]"
                    >
                      <AppPreview16x9 project={project} />
                    </a>

                    {/* Bottom App Info Area */}
                    <div className="p-4 flex flex-col gap-2.5 flex-1">
                      <div className="flex items-center justify-between gap-2.5">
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
                            <h2 className="text-[15px] leading-[1.25] font-semibold truncate">
                              <a
                                href={`/projects/${project.slug}`}
                                className="hover:text-[var(--ap-blue)] transition-colors text-[var(--ap-text)]"
                              >
                                {project.name}
                              </a>
                            </h2>
                            {/* Single-line clean metadata — never wraps awkwardly */}
                            <div className="flex items-center gap-1.5 text-xs text-[var(--ap-muted)] mt-0.5 tabular whitespace-nowrap overflow-hidden">
                              <span className="shrink-0">{platformLabel(project.platform)}</span>
                              {liveRel ? (
                                <>
                                  {(project.review_count ?? 0) > 0 ? (
                                    <>
                                      <span>•</span>
                                      <span className="inline-flex items-center gap-0.5 font-semibold text-[var(--ap-text)] shrink-0">
                                        {(project.avg_rating ?? 0).toFixed(1).replace('.', ',')}
                                        <Star className="w-3 h-3 fill-current text-[var(--ap-blue)]" />
                                      </span>
                                    </>
                                  ) : null}
                                  {liveRel.file_size_bytes > 0 ? (
                                    <>
                                      <span>•</span>
                                      <span className="truncate">{formatBytes(liveRel.file_size_bytes)}</span>
                                    </>
                                  ) : (
                                    <>
                                      <span>•</span>
                                      <span style={{ color: st.color }} className="font-semibold shrink-0">
                                        {st.label}
                                      </span>
                                    </>
                                  )}
                                </>
                              ) : (
                                <>
                                  <span>•</span>
                                  <span style={{ color: st.color }} className="font-semibold truncate">
                                    {st.label}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0">
                          {liveRel ? (
                            <UiButton
                              variant="primary"
                              size="sm"
                              href={`/api/download/${liveRel.id}`}
                              rel="nofollow"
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

                      <p className="text-sm leading-relaxed text-[var(--ap-muted)] line-clamp-2">
                        {project.tagline}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* APP STORE STYLE FLAT 2-SECTION ROWS: MOST DOWNLOADED & TOP RATED (2 cols desktop, 1 col mobile) */}
          {showDiscoverHighlights ? (
            <div className="mt-10 space-y-10">
              {/* ROW 1: MOST DOWNLOADED */}
              <Reveal>
                <section aria-label="Tải nhiều nhất">
                  <h2 className="text-lg sm:text-xl font-bold tight text-[var(--ap-text)] mb-4">
                    Tải nhiều nhất
                  </h2>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-1">
                    {topDownloaded.map((app) => {
                      const liveRel = isLiveDownloadable(app.latest_release)
                        ? app.latest_release!
                        : null;
                      const downloads = app.total_downloads ?? 0;

                      return (
                        <div
                          key={app.id}
                          className="group py-3 flex items-center justify-between gap-4 hover:bg-[var(--ap-bg-alt)]/60 px-2 -mx-2 rounded-xl transition-colors"
                        >
                          <a
                            href={`/projects/${app.slug}`}
                            className="flex items-center gap-3.5 min-w-0 flex-1"
                          >
                            <AppIconSvg
                              name={app.name}
                              slug={app.slug}
                              iconUrl={app.icon_url}
                              accentGradient={app.accent_gradient}
                              size="md"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="text-[15px] leading-[18px] font-medium text-[var(--ap-text)] group-hover:text-[var(--ap-blue)] transition-colors truncate">
                                {app.name}
                              </div>
                              <div className="text-xs text-[var(--ap-muted)] mt-0.5 line-clamp-1">
                                {app.tagline}
                              </div>
                              <div className="text-xs text-[var(--ap-muted)] mt-0.5 tabular">
                                {downloads > 0
                                  ? `${downloads.toLocaleString('vi-VN')} lượt tải • ${platformLabel(app.platform)}`
                                  : `Sắp ra mắt • ${platformLabel(app.platform)}`}
                              </div>
                            </div>
                          </a>

                          <div className="shrink-0">
                            {liveRel ? (
                              <UiButton
                                variant="soft"
                                size="sm"
                                href={`/api/download/${liveRel.id}`}
                              rel="nofollow"
                              >
                                Tải về
                              </UiButton>
                            ) : (
                              <UiButton variant="soft" size="sm" href={`/projects/${app.slug}`}>
                                Xem
                              </UiButton>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </Reveal>

              {/* ROW 2: TOP RATED */}
              <Reveal>
                <section aria-label="Đánh giá cao nhất">
                  <h2 className="text-lg sm:text-xl font-bold tight text-[var(--ap-text)] mb-4">
                    Đánh giá cao nhất
                  </h2>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-1">
                    {topRated.map((app) => {
                      const hasReviews = (app.review_count ?? 0) > 0;
                      const avg = app.avg_rating ?? 0;

                      return (
                        <div
                          key={app.id}
                          className="group py-3 flex items-center justify-between gap-4 hover:bg-[var(--ap-bg-alt)]/60 px-2 -mx-2 rounded-xl transition-colors"
                        >
                          <a
                            href={`/projects/${app.slug}`}
                            className="flex items-center gap-3.5 min-w-0 flex-1"
                          >
                            <AppIconSvg
                              name={app.name}
                              slug={app.slug}
                              iconUrl={app.icon_url}
                              accentGradient={app.accent_gradient}
                              size="md"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="text-[15px] leading-[18px] font-medium text-[var(--ap-text)] group-hover:text-[var(--ap-blue)] transition-colors truncate">
                                {app.name}
                              </div>
                              <div className="text-xs text-[var(--ap-muted)] mt-0.5 line-clamp-1">
                                {app.tagline}
                              </div>
                              <div className="flex items-center gap-1.5 text-xs text-[var(--ap-muted)] mt-0.5 tabular">
                                {hasReviews ? (
                                  <>
                                    <span className="inline-flex items-center gap-0.5 font-semibold text-[var(--ap-text)]">
                                      <span>{avg.toFixed(1).replace('.', ',')}</span>
                                      <Star className="w-3 h-3 fill-[var(--ap-blue)] text-[var(--ap-blue)]" />
                                    </span>
                                    <span>•</span>
                                    <span>{(app.review_count ?? 0).toLocaleString('vi-VN')} đánh giá</span>
                                  </>
                                ) : (
                                  <span>Chưa có đánh giá</span>
                                )}
                                <span>•</span>
                                <span>{platformLabel(app.platform)}</span>
                              </div>
                            </div>
                          </a>

                          <div className="shrink-0">
                            <UiButton variant="soft" size="sm" href={`/projects/${app.slug}#reviews`}>
                              {hasReviews ? 'Xem' : 'Đánh giá'}
                            </UiButton>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </Reveal>
            </div>
          ) : null}
        </section>
      ) : (
        /* DEDICATED UPDATES / RELEASES VIEW */
        <section key="updates-view" id="releases" className="animate-banner-swap">
          <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tight">Cập nhật mới nhất</h1>
              <p className="text-sm text-[var(--ap-muted)] mt-0.5">
                Bấm vào từng bản phát hành để xem ghi chú cập nhật và tải về nhanh.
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
            <div className="border-y border-[var(--ap-border)] py-10 text-center text-sm text-[var(--ap-muted)]">
              Chưa có phiên bản nào trong mục này.
            </div>
          ) : (
            <UiAccordion
              items={releaseAccordionItems}
              defaultValue={filteredReleases[0] ? [String(filteredReleases[0].id)] : undefined}
            />
          )}
        </section>
      )}
    </StoreShell>
  );
}

export function PlayStoreApp(props: PlayStoreAppProps) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <UserAuthProvider initialUser={props.initialUser ?? null}>
          <PlayStoreContent {...props} />
        </UserAuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
