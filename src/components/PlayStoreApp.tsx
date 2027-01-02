import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { ArrowLeft, ChevronRight, Download, Search, Star, X } from 'lucide-react';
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
import { FeaturedHeroBanner } from '@/components/FeaturedHeroBanner';
import { CategoriesHubView } from '@/components/CategoriesHubView';
import { Reveal } from '@/components/Motion';
import { getTaxonomyIcon } from '@/lib/taxonomyIcons';
import type {
  CategoryItem,
  PlatformItem,
  Project,
  PublicUser,
  ReleaseWithProject,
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

export interface PlayStoreAppProps {
  settings: SiteSettings;
  platforms?: PlatformItem[];
  categories?: CategoryItem[];
  projects: Project[];
  releases: ReleaseWithProject[];
  totalProjects: number;
  totalDownloads: number;
  altStoreSourceUrl: string;
  initialUser?: PublicUser | null;
}

type ReleaseStatusFilter = 'all' | 'live' | 'plan';

const RELEASE_STATUS_TABS: readonly UiTabOption<ReleaseStatusFilter>[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'live', label: 'Sẵn sàng' },
  { value: 'plan', label: 'Sắp ra mắt' },
];

function PlayStoreContent({
  settings,
  platforms = [],
  categories = [],
  projects,
  releases,
  altStoreSourceUrl,
}: PlayStoreAppProps) {
  const [platform, setPlatform] = useState<string>('all');
  const [category, setCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [releaseStatus, setReleaseStatus] = useState<ReleaseStatusFilter>('all');
  const [activeNav, setActiveNav] = useState<StoreNavKey>('discover');

  const showHeroSetting = settings.home_show_hero !== '0';
  const showCategoriesSetting = settings.home_show_categories !== '0';
  const showTopDownloadsSetting = settings.home_show_top_downloads !== '0';
  const showTopRatedSetting = settings.home_show_top_rated !== '0';
  const hideEmptyPlatforms = settings.sidebar_hide_empty_platforms === '1';

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get('tab');
      const qs = params.get('platform')?.trim().toLowerCase();
      const cat = params.get('category')?.trim().toLowerCase();
      const q = params.get('q');
      if (q) {
        setSearchQuery(q);
      }
      if (tab === 'updates' || window.location.hash === '#releases') {
        setActiveNav('updates');
      } else if (tab === 'categories') {
        setActiveNav('categories');
      } else if (tab === 'devices') {
        setActiveNav('devices');
        if (qs && qs !== 'all') setPlatform(qs);
      } else {
        if (qs && qs !== 'all') {
          setPlatform(qs);
          setActiveNav(qs);
        }
        if (cat && cat !== 'all') {
          setCategory(cat);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const isUpdatesView = activeNav === 'updates';
  const isCategoriesHubView = activeNav === 'categories' && !searchQuery.trim();
  const isDevicesMode =
    activeNav === 'devices' ||
    (activeNav !== 'discover' && activeNav !== 'categories' && activeNav !== 'updates');

  const projectById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const projectCountByPlatform = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of projects) {
      counts[p.platform] = (counts[p.platform] ?? 0) + 1;
    }
    return counts;
  }, [projects]);

  const projectCountByCategory = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of projects) {
      const key = p.category_slug || 'utilities';
      counts[key] = (counts[key] ?? 0) + 1;
    }
    return counts;
  }, [projects]);

  const visiblePlatforms = useMemo(() => {
    return platforms.filter((p) => {
      if (!p.is_visible) return false;
      if (hideEmptyPlatforms) {
        return (projectCountByPlatform[p.slug] ?? 0) > 0 || platform === p.slug;
      }
      return true;
    });
  }, [platforms, hideEmptyPlatforms, projectCountByPlatform, platform]);

  const visibleCategories = useMemo(
    () => categories.filter((c) => c.is_visible),
    [categories]
  );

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

  const categoryShelves = useMemo(() => {
    if (!showCategoriesSetting) return [];
    return visibleCategories
      .filter((c) => c.show_on_home)
      .map((cat) => ({
        category: cat,
        apps: projects
          .filter((p) => (p.category_slug || 'utilities') === cat.slug)
          .slice(0, 4),
      }))
      .filter((shelf) => shelf.apps.length > 0);
  }, [visibleCategories, projects, showCategoriesSetting]);

  const featuredProjects = useMemo(() => {
    const flagged = projects.filter((p) => p.featured_in_hero);
    return flagged.length > 0 ? flagged : projects.slice(0, 3);
  }, [projects]);

  const showDiscoverHighlights =
    !isUpdatesView &&
    !isCategoriesHubView &&
    activeNav === 'discover' &&
    platform === 'all' &&
    category === 'all' &&
    !searchQuery.trim() &&
    projects.length > 0;

  const hasDiscoverShelves =
    showDiscoverHighlights &&
    (categoryShelves.length > 0 || showTopDownloadsSetting || showTopRatedSetting);

  const showHeroBanner = showDiscoverHighlights && showHeroSetting && featuredProjects.length > 0;
  const showCatalogGrid = !showDiscoverHighlights || (!showHeroBanner && !hasDiscoverShelves);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      const matchPlatform =
        platform === 'all' ||
        (platform === 'web-cli'
          ? p.platform === 'web' || p.platform === 'cli' || p.platform === 'lib'
          : p.platform === platform);
      if (!matchPlatform) return false;

      const matchCategory =
        category === 'all' || (p.category_slug || 'utilities') === category;
      if (!matchCategory) return false;

      if (!q) return true;
      const hay = [
        p.name,
        p.tagline,
        p.platform,
        platformLabel(p.platform, platforms),
        p.category_slug,
        categoryLabel(p.category_slug || 'utilities', categories),
        ...p.tags,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [projects, platform, category, searchQuery, platforms, categories]);

  const filteredReleases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return releases.filter((r) => {
      if (releaseStatus !== 'all' && r.status !== releaseStatus) return false;
      if (!q) return true;
      const hay = [
        r.project_name,
        r.version,
        r.changelog_md,
        platformLabel(r.project_platform, platforms),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [releases, releaseStatus, searchQuery, platforms]);

  const syncUrl = (nextPlatform: string, nextCategory: string, nextNav: StoreNavKey) => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('tab');
      url.searchParams.delete('platform');
      url.searchParams.delete('category');
      if (nextNav === 'updates') {
        url.searchParams.set('tab', 'updates');
      } else if (nextNav === 'categories') {
        url.searchParams.set('tab', 'categories');
      } else if (nextNav === 'devices') {
        url.searchParams.set('tab', 'devices');
        if (nextPlatform !== 'all') url.searchParams.set('platform', nextPlatform);
      } else {
        if (nextPlatform !== 'all') url.searchParams.set('platform', nextPlatform);
        if (nextCategory !== 'all') url.searchParams.set('category', nextCategory);
      }
      window.history.replaceState({}, '', url.pathname + (url.search ? url.search : ''));
    } catch {
      // ignore
    }
  };

  const handleSidebarNav = (nav: StoreNavKey) => {
    setActiveNav(nav);
    if (nav === 'updates') {
      syncUrl('all', 'all', 'updates');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (nav === 'categories') {
      setPlatform('all');
      setCategory('all');
      setSearchQuery('');
      syncUrl('all', 'all', 'categories');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (nav === 'devices') {
      setCategory('all');
      syncUrl(platform, 'all', 'devices');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (nav === 'discover') {
      setPlatform('all');
      setCategory('all');
      syncUrl('all', 'all', 'discover');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    // Specific platform clicked (from Desktop Sidebar or Categories Hub)
    setPlatform(nav);
    setCategory('all');
    syncUrl(nav, 'all', nav);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectPlatformChip = (next: string) => {
    const nextNav = next === 'all' ? 'devices' : next;
    setPlatform(next);
    setActiveNav(nextNav);
    syncUrl(next, category, nextNav);
  };

  const handleSelectCategory = (nextCat: string) => {
    if (nextCat === 'all') {
      setCategory('all');
      setActiveNav(platform === 'all' ? 'discover' : platform);
      syncUrl(platform, 'all', platform === 'all' ? 'discover' : platform);
      return;
    }
    setPlatform('all');
    setCategory(nextCat);
    setActiveNav('discover');
    syncUrl('all', nextCat, 'discover');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activePlatformLabel =
    platform === 'all'
      ? undefined
      : platform === 'web-cli'
        ? 'Web / CLI'
        : platforms.find((p) => p.slug === platform)?.name ?? platformLabel(platform, platforms);

  const activeCategoryObj =
    category === 'all' ? undefined : categories.find((c) => c.slug === category);
  const activeCategoryLabel =
    category === 'all' ? undefined : activeCategoryObj?.name ?? categoryLabel(category, categories);

  const catalogHeading = (() => {
    if (searchQuery.trim()) {
      return `Kết quả cho “${searchQuery.trim()}”`;
    }
    if (platform !== 'all' && category !== 'all') {
      return `${activeCategoryLabel} cho ${activePlatformLabel}`;
    }
    if (category !== 'all') {
      return activeCategoryLabel || 'Thể loại';
    }
    if (platform !== 'all') {
      return `Ứng dụng cho ${activePlatformLabel}`;
    }
    if (activeNav === 'devices') {
      return 'Ứng dụng theo Thiết bị & Nền tảng';
    }
    return 'Ứng dụng miễn phí & mã nguồn mở';
  })();

  const showMobilePlatformChips = isDevicesMode && visiblePlatforms.length > 0;

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    if (val.trim() && activeNav === 'categories') {
      setActiveNav('discover');
    }
  };

  const searchPlaceholder = isUpdatesView
    ? 'Tìm phiên bản, ứng dụng, ghi chú cập nhật…'
    : 'Tìm ứng dụng, thể loại, nền tảng…';

  const topBar = (
    <div
      className={`sticky top-13 lg:top-0 z-20 glass-bar border-b border-[var(--ap-border)] ${
        showMobilePlatformChips ? 'block' : 'hidden lg:block'
      }`}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 lg:py-3 flex flex-col gap-2.5">
        {/* Desktop Search + Active Filters + Google Auth */}
        <div className="hidden lg:flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <div className="w-full max-w-md min-w-0">
              <UiInput
                value={searchQuery}
                onValueChange={handleSearchChange}
                placeholder={searchPlaceholder}
                aria-label="Tìm kiếm"
                start={<Search />}
                className="w-full !rounded-full"
              />
            </div>

            {!isUpdatesView && !isCategoriesHubView && platform !== 'all' ? (
              <button
                type="button"
                onClick={() => handleSidebarNav('discover')}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-semibold bg-[var(--ap-blue-soft)] text-[var(--ap-blue)] hover:opacity-85 cursor-pointer transition-opacity shrink-0"
              >
                <span>{activePlatformLabel}</span>
                <X className="w-3.5 h-3.5" />
              </button>
            ) : null}

            {!isUpdatesView && !isCategoriesHubView && category !== 'all' ? (
              <button
                type="button"
                onClick={() => handleSelectCategory('all')}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-semibold bg-[var(--ap-blue-soft)] text-[var(--ap-blue)] hover:opacity-85 cursor-pointer transition-opacity shrink-0"
              >
                <span>{activeCategoryLabel}</span>
                <X className="w-3.5 h-3.5" />
              </button>
            ) : null}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <GoogleAuthButton />
          </div>
        </div>

        {/* Single clean platform selector row ONLY inside the "Thiết bị" tab on Mobile/Tablet (< lg) */}
        {showMobilePlatformChips ? (
          <div className="flex lg:hidden items-center gap-1.5 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => handleSelectPlatformChip('all')}
              className={`h-8.5 px-3 rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors border shrink-0 ${
                platform === 'all'
                  ? 'border-[#0071E3] bg-[var(--ap-blue-soft)] text-[var(--ap-blue)] dark:border-[#2997FF]'
                  : 'border-[var(--ap-border)] bg-[var(--ap-card-strong)] text-[var(--ap-muted)]'
              }`}
            >
              <span>Tất cả thiết bị</span>
            </button>
            {visiblePlatforms.map((plat) => {
              const Icon = getTaxonomyIcon(plat.icon);
              const active = platform === plat.slug;
              const count = projectCountByPlatform[plat.slug] ?? 0;
              return (
                <button
                  key={plat.slug}
                  type="button"
                  onClick={() => handleSelectPlatformChip(plat.slug)}
                  className={`h-8.5 px-3 rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors border shrink-0 ${
                    active
                      ? 'border-[#0071E3] bg-[var(--ap-blue-soft)] text-[var(--ap-blue)] dark:border-[#2997FF]'
                      : 'border-[var(--ap-border)] bg-[var(--ap-card-strong)] text-[var(--ap-muted)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{plat.name}</span>
                  {count > 0 ? (
                    <span className="text-[11px] opacity-65 tabular">{count}</span>
                  ) : null}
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
              <span className="text-[15px] font-bold text-[var(--ap-text)] [overflow-wrap:anywhere]">
                {rel.project_name}
              </span>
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
              <span>{platformLabel(rel.project_platform, platforms)}</span>
              <span>• {formatDate(rel.released_at)}</span>
              {rel.file_size_bytes > 0 ? <span>• {formatBytes(rel.file_size_bytes)}</span> : null}
              {isLive ? <span>• {rel.download_count.toLocaleString('vi-VN')} lượt tải</span> : null}
            </div>
          </div>
        </div>
      ),
      content: (
        <div className="space-y-3 pt-1 min-w-0">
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
      platforms={platforms}
      categories={showCategoriesSetting ? visibleCategories : []}
      activeCategory={category}
      onSelectCategory={handleSelectCategory}
      projectCountByPlatform={projectCountByPlatform}
      projectCountByCategory={projectCountByCategory}
      hideEmptyPlatforms={hideEmptyPlatforms}
      mobileSearch={{
        value: searchQuery,
        onChange: handleSearchChange,
        placeholder: searchPlaceholder,
      }}
      hasMobileSubBar={showMobilePlatformChips}
      topBar={topBar}
    >
      {isUpdatesView ? (
        /* DEDICATED UPDATES / RELEASES VIEW */
        <section key="updates-view" id="releases" className="animate-banner-swap min-w-0">
          <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
            <div className="min-w-0">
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
            <div className="py-12 text-center text-sm text-[var(--ap-muted)]">
              Chưa có phiên bản nào trong mục này.
            </div>
          ) : (
            <UiAccordion
              items={releaseAccordionItems}
              defaultValue={filteredReleases[0] ? [String(filteredReleases[0].id)] : undefined}
            />
          )}
        </section>
      ) : isCategoriesHubView ? (
        /* APPLE APP STORE-STYLE COLORFUL CATEGORIES DIRECTORY */
        <CategoriesHubView
          categories={visibleCategories}
          platforms={visiblePlatforms}
          projectCountByCategory={projectCountByCategory}
          projectCountByPlatform={projectCountByPlatform}
          onSelectCategory={handleSelectCategory}
          onSelectPlatform={(slug) => handleSidebarNav(slug)}
        />
      ) : (
        /* DISCOVER / DEVICES / CATEGORY FILTERED CATALOG VIEW */
        <section key={`catalog-${activeNav}-${platform}-${category}`} id="catalog" className="animate-banner-swap min-w-0">
          {/* FEATURED HERO BANNER SLIDER (Default Discover view only) */}
          {showHeroBanner ? (
            <FeaturedHeroBanner
              projects={featuredProjects}
              platforms={platforms}
              categories={visibleCategories}
            />
          ) : null}

          {/* FILTERED / SEARCH / DEVICES APP GRID */}
          {showCatalogGrid ? (
            <>
              {/* Quick Back to Categories Hub when browsing a selected category */}
              {category !== 'all' && !searchQuery.trim() ? (
                <div className="mb-2.5">
                  <button
                    type="button"
                    onClick={() => handleSidebarNav('categories')}
                    className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-semibold text-[var(--ap-blue)] hover:opacity-80 cursor-pointer transition-opacity"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Danh mục</span>
                  </button>
                </div>
              ) : null}

              <div className="flex items-baseline justify-between gap-3 mb-4">
                <div className="min-w-0">
                  <h1 className="text-xl sm:text-2xl font-bold tight leading-snug [overflow-wrap:anywhere]">
                    {catalogHeading}
                  </h1>
                  {activeCategoryObj?.description ? (
                    <p className="text-xs sm:text-sm text-[var(--ap-muted)] mt-0.5 [overflow-wrap:anywhere]">
                      {activeCategoryObj.description}
                    </p>
                  ) : null}
                </div>
                <span className="text-[13px] font-medium tabular text-[var(--ap-muted)] shrink-0">
                  {filteredProjects.length} kết quả
                </span>
              </div>

              {filteredProjects.length === 0 ? (
                <div className="py-14 text-center space-y-3">
                  <div className="text-sm font-semibold text-[var(--ap-text)]">
                    Không tìm thấy ứng dụng phù hợp
                  </div>
                  <p className="text-xs text-[var(--ap-muted)]">
                    Thử chọn nền tảng, thể loại hoặc từ khóa tìm kiếm khác.
                  </p>
                  {platform !== 'all' || category !== 'all' || searchQuery.trim() ? (
                    <div className="flex items-center justify-center gap-2">
                      <UiButton
                        variant="soft"
                        size="sm"
                        onClick={() => {
                          setSearchQuery('');
                          setPlatform('all');
                          setCategory('all');
                          setActiveNav('discover');
                          syncUrl('all', 'all', 'discover');
                        }}
                      >
                        Về Trang khám phá
                      </UiButton>
                      <UiButton
                        variant="outline"
                        size="sm"
                        onClick={() => handleSidebarNav('categories')}
                      >
                        Xem tất cả Danh mục
                      </UiButton>
                    </div>
                  ) : null}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filteredProjects.map((project, idx) => {
                    const liveRel = isLiveDownloadable(project.latest_release)
                      ? project.latest_release!
                      : null;
                    const st = projectStatusMeta(liveRel && project.status === 'plan' ? 'live' : project.status);
                    const catName = categoryLabel(project.category_slug || 'utilities', categories);

                    return (
                      <article
                        key={project.id}
                        style={{ '--stagger-i': idx } as CSSProperties}
                        className="flat-app-card animate-stagger group flex flex-col min-w-0"
                      >
                        {/* Top 16:9 Preview Banner */}
                        <a
                          href={`/projects/${project.slug}`}
                          className="block border-b border-[var(--ap-border)]"
                        >
                          <AppPreview16x9 project={project} />
                        </a>

                        {/* Bottom App Info Area */}
                        <div className="p-4 flex flex-col gap-2.5 flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2.5 min-w-0">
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
                                <div className="flex items-center gap-1.5 text-xs text-[var(--ap-muted)] mt-0.5 tabular whitespace-nowrap overflow-hidden">
                                  <span className="shrink-0">{platformLabel(project.platform, platforms)}</span>
                                  <span>•</span>
                                  <span className="truncate">{catName}</span>
                                  {liveRel ? (
                                    (project.review_count ?? 0) > 0 ? (
                                      <>
                                        <span>•</span>
                                        <span className="inline-flex items-center gap-0.5 font-semibold text-[var(--ap-text)] shrink-0">
                                          {(project.avg_rating ?? 0).toFixed(1).replace('.', ',')}
                                          <Star className="w-3 h-3 fill-current text-[var(--ap-blue)]" />
                                        </span>
                                      </>
                                    ) : liveRel.file_size_bytes > 0 ? (
                                      <>
                                        <span>•</span>
                                        <span className="shrink-0">{formatBytes(liveRel.file_size_bytes)}</span>
                                      </>
                                    ) : null
                                  ) : (
                                    <>
                                      <span>•</span>
                                      <span style={{ color: st.color }} className="font-semibold shrink-0">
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

                          <p className="text-sm leading-relaxed text-[var(--ap-muted)] line-clamp-2 [overflow-wrap:anywhere]">
                            {project.tagline}
                          </p>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          ) : null}

          {/* CUSTOMIZABLE HOMEPAGE SECTIONS: CATEGORY SHELVES + TOP DOWNLOADS + TOP RATED */}
          {showDiscoverHighlights ? (
            <div className={showHeroBanner ? 'mt-5 sm:mt-9 space-y-10' : 'mt-2 space-y-10'}>
              {/* CATEGORY SHELVES */}
              {categoryShelves.map(({ category: cat, apps }) => {
                const CatIcon = getTaxonomyIcon(cat.icon);
                return (
                  <Reveal key={cat.slug}>
                    <section aria-label={cat.name}>
                      <div className="flex items-center justify-between gap-3 mb-4">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-8 h-8 rounded-xl bg-[var(--ap-blue-soft)] text-[var(--ap-blue)] flex items-center justify-center shrink-0">
                            <CatIcon className="w-4 h-4" />
                          </span>
                          <div className="min-w-0">
                            <h2 className="text-lg sm:text-xl font-bold tight text-[var(--ap-text)] truncate">
                              {cat.name}
                            </h2>
                            {cat.description ? (
                              <p className="text-xs text-[var(--ap-muted)] truncate">
                                {cat.description}
                              </p>
                            ) : null}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSelectCategory(cat.slug)}
                          className="inline-flex items-center gap-1 text-xs sm:text-[13px] font-semibold text-[var(--ap-blue)] hover:opacity-80 cursor-pointer transition-opacity shrink-0"
                        >
                          <span>Xem tất cả</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-1">
                        {apps.map((app) => {
                          const liveRel = isLiveDownloadable(app.latest_release)
                            ? app.latest_release!
                            : null;
                          const st = projectStatusMeta(liveRel && app.status === 'plan' ? 'live' : app.status);

                          return (
                            <div
                              key={app.id}
                              className="group py-3 flex items-center justify-between gap-4 hover:bg-[var(--ap-bg-alt)]/60 px-2 -mx-2 rounded-xl transition-colors min-w-0"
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
                                  <div className="text-xs text-[var(--ap-muted)] mt-0.5 line-clamp-1 [overflow-wrap:anywhere]">
                                    {app.tagline}
                                  </div>
                                  <div className="text-xs text-[var(--ap-muted)] mt-0.5 tabular truncate">
                                    {platformLabel(app.platform, platforms)} •{' '}
                                    <span style={{ color: st.color }} className="font-medium">
                                      {st.label}
                                    </span>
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
                );
              })}

              {/* ROW: MOST DOWNLOADED */}
              {showTopDownloadsSetting ? (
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
                        const st = projectStatusMeta(liveRel && app.status === 'plan' ? 'live' : app.status);
                        const downloads = app.total_downloads ?? 0;

                        return (
                          <div
                            key={app.id}
                            className="group py-3 flex items-center justify-between gap-4 hover:bg-[var(--ap-bg-alt)]/60 px-2 -mx-2 rounded-xl transition-colors min-w-0"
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
                                <div className="text-xs text-[var(--ap-muted)] mt-0.5 line-clamp-1 [overflow-wrap:anywhere]">
                                  {app.tagline}
                                </div>
                                <div className="text-xs text-[var(--ap-muted)] mt-0.5 tabular truncate">
                                  {liveRel
                                    ? `${downloads.toLocaleString('vi-VN')} lượt tải • ${platformLabel(app.platform, platforms)}`
                                    : `${st.label} • ${platformLabel(app.platform, platforms)}`}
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
              ) : null}

              {/* ROW: TOP RATED */}
              {showTopRatedSetting ? (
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
                            className="group py-3 flex items-center justify-between gap-4 hover:bg-[var(--ap-bg-alt)]/60 px-2 -mx-2 rounded-xl transition-colors min-w-0"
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
                                <div className="text-xs text-[var(--ap-muted)] mt-0.5 line-clamp-1 [overflow-wrap:anywhere]">
                                  {app.tagline}
                                </div>
                                <div className="flex items-center gap-1.5 text-xs text-[var(--ap-muted)] mt-0.5 tabular truncate">
                                  {hasReviews ? (
                                    <>
                                      <span className="inline-flex items-center gap-0.5 font-semibold text-[var(--ap-text)] shrink-0">
                                        <span>{avg.toFixed(1).replace('.', ',')}</span>
                                        <Star className="w-3 h-3 fill-[var(--ap-blue)] text-[var(--ap-blue)]" />
                                      </span>
                                      <span>•</span>
                                      <span className="shrink-0">
                                        {(app.review_count ?? 0).toLocaleString('vi-VN')} đánh giá
                                      </span>
                                    </>
                                  ) : (
                                    <span className="shrink-0">Chưa có đánh giá</span>
                                  )}
                                  <span>•</span>
                                  <span className="truncate">{platformLabel(app.platform, platforms)}</span>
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
              ) : null}
            </div>
          ) : null}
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
