import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import {
  Copy,
  Download,
  Laptop,
  Monitor,
  Search,
  Smartphone,
  Star,
  Terminal,
  Trophy,
  X,
} from 'lucide-react';
import { UiButton } from '@/components/ui/UiButton';
import { UiInput } from '@/components/ui/UiInput';
import { UiTabs, type UiTabOption } from '@/components/ui/UiTabs';
import { UiAccordion } from '@/components/ui/UiAccordion';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider, useToast } from '@/context/ToastContext';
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
  const { showToast } = useToast();

  const [platform, setPlatform] = useState<PlatformFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [releaseStatus, setReleaseStatus] = useState<ReleaseStatusFilter>('all');
  const [activeNav, setActiveNav] = useState<StoreNavKey>('discover');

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

  const activePlatformLabel = DEVICE_CHIPS.find((c) => c.id === platform)?.label;

  // Sticky Header: Desktop has Search + active filter pill + Google Account (NO duplicate platform tabs!).
  // Mobile (< lg) shows compact horizontal platform chips since left sidebar is hidden.
  const topBar = (
    <div className="sticky top-13 lg:top-0 z-20 glass-bar border-b border-[var(--ap-border)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <div className="w-full max-w-md">
              <UiInput
                value={searchQuery}
                onValueChange={setSearchQuery}
                placeholder="Tìm ứng dụng, tính năng, nền tảng…"
                aria-label="Tìm kiếm ứng dụng"
                start={<Search />}
                className="w-full !rounded-full"
              />
            </div>

            {platform !== 'all' ? (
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

        {/* Mobile-only platform chips (sidebar is hidden on < lg) */}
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
      {/* 1. FLAT APP CARDS GRID */}
      <section id="catalog" className="scroll-mt-24">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h1 className="text-xl sm:text-2xl font-bold tight">
            {platform === 'all'
              ? 'Ứng dụng miễn phí & mã nguồn mở'
              : `Ứng dụng cho ${activePlatformLabel ?? platform}`}
          </h1>
          <span className="text-[13px] font-medium tabular text-[var(--ap-muted)] shrink-0">
            {filteredProjects.length} kết quả
          </span>
        </div>

        {filteredProjects.length === 0 ? (
          <div className="border-y border-[var(--ap-border)] py-10 text-center text-sm text-[var(--ap-muted)]">
            Không tìm thấy ứng dụng nào khớp với bộ lọc hiện tại.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredProjects.map((project, idx) => {
              const liveRel =
                project.latest_release?.status === 'live' && project.latest_release.r2_key
                  ? project.latest_release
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
                    <div className="flex items-start justify-between gap-2.5">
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
                          <h3 className="text-base font-bold tight truncate">
                            <a
                              href={`/projects/${project.slug}`}
                              className="hover:text-[var(--ap-blue)] transition-colors text-[var(--ap-text)]"
                            >
                              {project.name}
                            </a>
                          </h3>
                          <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--ap-muted)] mt-0.5 tabular">
                            <span>{platformLabel(project.platform)}</span>
                            <span>•</span>
                            <span style={{ color: st.color }} className="font-semibold">
                              {st.label}
                            </span>
                            {(project.review_count ?? 0) > 0 ? (
                              <>
                                <span>•</span>
                                <span className="inline-flex items-center gap-0.5 font-semibold text-[var(--ap-text)]">
                                  {(project.avg_rating ?? 0).toFixed(1).replace('.', ',')}
                                  <Star className="w-3 h-3 fill-current text-[var(--ap-blue)]" />
                                </span>
                              </>
                            ) : null}
                            {liveRel && liveRel.file_size_bytes > 0 ? (
                              <>
                                <span>•</span>
                                <span>{formatBytes(liveRel.file_size_bytes)}</span>
                              </>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0 pt-0.5">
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

                    <p className="text-sm leading-relaxed text-[var(--ap-muted)] line-clamp-2">
                      {project.tagline}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. FLAT 2-COLUMN TOP FREE CHARTS */}
      {topCharts.length > 0 ? (
        <Reveal className="mt-9 pt-7 border-t border-[var(--ap-border)]">
          <section aria-label="Bảng xếp hạng miễn phí">
            <div className="flex items-center gap-2 mb-3.5">
              <Trophy className="w-5 h-5 text-[var(--ap-blue)]" />
              <h2 className="text-xl sm:text-2xl font-bold tight">Bảng xếp hạng miễn phí</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 border-t border-[var(--ap-border)]">
              {topCharts.map((app, index) => {
                const liveRel =
                  app.latest_release?.status === 'live' && app.latest_release.r2_key
                    ? app.latest_release
                    : null;
                return (
                  <div
                    key={app.id}
                    className="px-1.5 py-3 flex items-center justify-between gap-3 border-b border-[var(--ap-border)] hover:bg-[var(--ap-bg-alt)] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-5 text-center text-[15px] font-bold tabular text-[var(--ap-muted)] shrink-0">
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
                          className="text-[15px] font-bold tight hover:text-[var(--ap-blue)] transition-colors text-[var(--ap-text)] block truncate"
                        >
                          {app.name}
                        </a>
                        <div className="text-[13px] text-[var(--ap-muted)] truncate tabular mt-0.5">
                          {platformLabel(app.platform)}
                          {app.latest_release ? ` • v${app.latest_release.version}` : ''}
                          {liveRel && liveRel.file_size_bytes > 0
                            ? ` • ${formatBytes(liveRel.file_size_bytes)}`
                            : ''}
                          {(app.review_count ?? 0) > 0
                            ? ` • ${(app.avg_rating ?? 0).toFixed(1).replace('.', ',')}★`
                            : liveRel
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
        </Reveal>
      ) : null}

      {/* 4. RECENT RELEASES & CHANGELOGS */}
      <Reveal className="mt-9 pt-7 border-t border-[var(--ap-border)]">
        <section id="releases" className="scroll-mt-24">
          <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold tight">Phiên bản mới nhất</h2>
              <p className="text-sm text-[var(--ap-muted)] mt-0.5">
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
            <div className="border-y border-[var(--ap-border)] py-8 text-center text-sm text-[var(--ap-muted)]">
              Chưa có phiên bản nào trong mục này.
            </div>
          ) : (
            <UiAccordion items={releaseAccordionItems} />
          )}
        </section>
      </Reveal>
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
