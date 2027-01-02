import { Compass, Github, Moon, RefreshCw, Sun } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTheme } from '@/context/ThemeContext';
import { GoogleAuthButton } from '@/components/GoogleAuthButton';
import { PhoLabsLogo } from '@/components/PhoLabsLogo';
import { PwaInstallButton } from '@/components/PwaInstallButton';
import { getTaxonomyIcon } from '@/lib/taxonomyIcons';
import type { CategoryItem, PlatformItem } from '@/lib/types';

export type StoreNavKey = string;

interface StoreShellProps {
  siteName: string;
  githubUrl?: string;
  footerText: string;
  altStoreSourceUrl: string;
  activeNav: StoreNavKey;
  onSelectNav?: (nav: StoreNavKey) => void;
  platforms?: PlatformItem[];
  categories?: CategoryItem[];
  activeCategory?: string;
  onSelectCategory?: (slug: string) => void;
  projectCountByPlatform?: Record<string, number>;
  projectCountByCategory?: Record<string, number>;
  hideEmptyPlatforms?: boolean;
  topBar?: ReactNode;
  fullBleedTop?: ReactNode;
  children: ReactNode;
}

const FALLBACK_PLATFORMS: PlatformItem[] = [
  { id: 1, slug: 'ios', name: 'iPhone / iOS', short_label: 'iOS', icon: 'smartphone', sort_order: 1, is_visible: true },
  { id: 2, slug: 'macos', name: 'macOS', short_label: 'macOS', icon: 'laptop', sort_order: 2, is_visible: true },
  { id: 3, slug: 'windows', name: 'Windows', short_label: 'Windows', icon: 'monitor', sort_order: 3, is_visible: true },
  { id: 4, slug: 'android', name: 'Android', short_label: 'Android', icon: 'smartphone', sort_order: 4, is_visible: true },
  { id: 5, slug: 'web', name: 'Web App', short_label: 'Web', icon: 'globe', sort_order: 5, is_visible: true },
  { id: 6, slug: 'cli', name: 'CLI / Terminal', short_label: 'CLI', icon: 'terminal', sort_order: 6, is_visible: true },
];

const SIDEBAR_MAIN: { id: StoreNavKey; label: string; icon: typeof Compass }[] = [
  { id: 'discover', label: 'Khám phá', icon: Compass },
  { id: 'updates', label: 'Cập nhật mới', icon: RefreshCw },
];

export function StoreShell({
  siteName,
  githubUrl,
  footerText,
  activeNav,
  onSelectNav,
  platforms,
  categories,
  activeCategory = 'all',
  onSelectCategory,
  projectCountByPlatform,
  projectCountByCategory,
  hideEmptyPlatforms = false,
  topBar,
  fullBleedTop,
  children,
}: StoreShellProps) {
  const { isDark, toggleTheme } = useTheme();

  const resolvedPlatforms = platforms && platforms.length > 0 ? platforms : FALLBACK_PLATFORMS;
  const visiblePlatforms = resolvedPlatforms.filter((p) => {
    if (!p.is_visible) return false;
    if (hideEmptyPlatforms && projectCountByPlatform) {
      const count = projectCountByPlatform[p.slug] ?? 0;
      return count > 0 || activeNav === p.slug;
    }
    return true;
  });

  const visibleCategories = (categories ?? []).filter((c) => c.is_visible);

  // Build mobile bottom tabs: Discover + top 2 platforms (preferring ones with apps) + Updates
  const mobileTopPlatforms = (() => {
    const sorted = [...visiblePlatforms].sort((a, b) => {
      const ca = projectCountByPlatform?.[a.slug] ?? 0;
      const cb = projectCountByPlatform?.[b.slug] ?? 0;
      if ((ca > 0) !== (cb > 0)) return cb > 0 ? 1 : -1;
      return a.sort_order - b.sort_order;
    });
    return sorted.slice(0, 2);
  })();

  const handleNavClick = (nav: StoreNavKey) => {
    if (onSelectNav) {
      onSelectNav(nav);
      return;
    }
    if (nav === 'updates') {
      window.location.href = '/?tab=updates';
    } else if (nav === 'discover') {
      window.location.href = '/';
    } else {
      window.location.href = `/?platform=${encodeURIComponent(nav)}`;
    }
  };

  const handleCategoryClick = (slug: string) => {
    if (onSelectCategory) {
      onSelectCategory(slug);
      return;
    }
    if (slug === 'all') {
      window.location.href = '/';
    } else {
      window.location.href = `/?category=${encodeURIComponent(slug)}`;
    }
  };

  return (
    <div className="min-h-screen flex bg-[var(--ap-bg)] text-[var(--ap-text)]">
      {/* DESKTOP FIXED LEFT SIDEBAR */}
      <aside
        className="hidden lg:flex lg:flex-col lg:w-[236px] lg:shrink-0 lg:sticky lg:top-0 lg:h-screen border-r border-[var(--ap-border)] bg-[var(--ap-bg-alt)] px-3 py-3.5"
        aria-label="Danh mục kho ứng dụng"
      >
        {/* Brand + Theme Toggle */}
        <div className="flex items-center justify-between gap-2 px-1.5 pb-3.5 mb-3 border-b border-[var(--ap-border)]">
          <a href="/" className="flex items-center gap-2.5 min-w-0 group">
            <PhoLabsLogo className="w-7 h-7 rounded-lg transition-transform duration-200 group-hover:scale-105" />
            <span className="font-display text-[16px] font-bold tight truncate">{siteName}</span>
          </a>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
            title={isDark ? 'Giao diện sáng' : 'Giao diện tối'}
            className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer text-[var(--ap-muted)] hover:text-[var(--ap-text)] hover:bg-[var(--ap-card-strong)] transition-colors shrink-0"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation Sections */}
        <nav className="flex-1 space-y-5 overflow-y-auto no-scrollbar">
          <div>
            <div className="px-2.5 mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--ap-muted)]">
              Kho ứng dụng
            </div>
            <div className="space-y-0.5">
              {SIDEBAR_MAIN.map(({ id, label, icon: Icon }) => {
                const active = activeNav === id && (id !== 'discover' || activeCategory === 'all');
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleNavClick(id)}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-sm font-semibold cursor-pointer transition-all duration-150 ${
                      active
                        ? 'bg-[var(--ap-blue-soft)] text-[var(--ap-blue)]'
                        : 'text-[var(--ap-muted)] hover:bg-[var(--ap-card-strong)] hover:text-[var(--ap-text)]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" strokeWidth={2} />
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {visiblePlatforms.length > 0 ? (
            <div>
              <div className="px-2.5 mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--ap-muted)]">
                Thiết bị &amp; Nền tảng
              </div>
              <div className="space-y-0.5">
                {visiblePlatforms.map((plat) => {
                  const Icon = getTaxonomyIcon(plat.icon);
                  const active = activeNav === plat.slug;
                  const count = projectCountByPlatform?.[plat.slug];
                  return (
                    <button
                      key={plat.slug}
                      type="button"
                      onClick={() => handleNavClick(plat.slug)}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-sm font-semibold cursor-pointer transition-all duration-150 ${
                        active
                          ? 'bg-[var(--ap-blue-soft)] text-[var(--ap-blue)]'
                          : 'text-[var(--ap-muted)] hover:bg-[var(--ap-card-strong)] hover:text-[var(--ap-text)]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{plat.name}</span>
                      </span>
                      {typeof count === 'number' && count > 0 ? (
                        <span className="text-[11px] font-medium tabular opacity-70 shrink-0">
                          {count}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {visibleCategories.length > 0 ? (
            <div>
              <div className="px-2.5 mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--ap-muted)]">
                Thể loại
              </div>
              <div className="space-y-0.5">
                {visibleCategories.map((cat) => {
                  const Icon = getTaxonomyIcon(cat.icon);
                  const active = activeNav !== 'updates' && activeCategory === cat.slug;
                  const count = projectCountByCategory?.[cat.slug];
                  return (
                    <button
                      key={cat.slug}
                      type="button"
                      onClick={() => handleCategoryClick(active ? 'all' : cat.slug)}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-sm font-semibold cursor-pointer transition-all duration-150 ${
                        active
                          ? 'bg-[var(--ap-blue-soft)] text-[var(--ap-blue)]'
                          : 'text-[var(--ap-muted)] hover:bg-[var(--ap-card-strong)] hover:text-[var(--ap-text)]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{cat.name}</span>
                      </span>
                      {typeof count === 'number' && count > 0 ? (
                        <span className="text-[11px] font-medium tabular opacity-70 shrink-0">
                          {count}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </nav>

        {/* Bottom Utility Actions */}
        <div className="pt-2.5 mt-3 border-t border-[var(--ap-border)] space-y-1">
          <PwaInstallButton label="Cài ứng dụng PhoLabs" />

          {githubUrl ? (
            <a
              href={githubUrl}
              target="_blank"
              rel="noreferrer"
              className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[13px] font-medium text-[var(--ap-muted)] hover:text-[var(--ap-text)] hover:bg-[var(--ap-card-strong)] transition-colors"
            >
              <span className="inline-flex items-center gap-2">
                <Github className="w-3.5 h-3.5" />
                <span>Mã nguồn GitHub</span>
              </span>
              <span>↗</span>
            </a>
          ) : null}
        </div>
      </aside>

      {/* MAIN COLUMN */}
      <div className="flex-1 min-w-0 flex flex-col pb-20 lg:pb-0">
        {/* MOBILE TOP BAR */}
        <header className="lg:hidden sticky top-0 z-30 glass-bar border-b border-[var(--ap-border)] px-4 h-13 flex items-center justify-between gap-2">
          <a href="/" className="flex items-center gap-2 min-w-0">
            <PhoLabsLogo className="w-6.5 h-6.5 rounded-md" />
            <span className="font-display text-[15px] font-bold tight truncate">{siteName}</span>
          </a>

          <div className="flex items-center gap-1.5">
            <GoogleAuthButton compact />

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
              className="w-8 h-8 rounded-full flex items-center justify-center border border-[var(--ap-border)] bg-[var(--ap-card)] text-[var(--ap-text)] cursor-pointer shrink-0"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* OPTIONAL STICKY STORE TOOLBAR */}
        {topBar}

        {/* OPTIONAL FULL-BLEED TOP HERO */}
        {fullBleedTop}

        {/* PAGE CONTENT */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 animate-page-in min-w-0">
          {children}
        </main>

        {/* CLEAN PUBLIC FOOTER */}
        <footer className="mt-auto w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-[13px] text-[var(--ap-muted)]">
          <div className="py-6 border-t border-[var(--ap-border)] flex flex-wrap items-center justify-between gap-3">
            <span className="[overflow-wrap:anywhere]">{footerText}</span>
            <div className="flex items-center gap-4">
              {githubUrl ? (
                <a
                  href={githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:opacity-80 transition-opacity text-[var(--ap-text)]"
                >
                  GitHub
                </a>
              ) : null}
              <a href="/sitemap.xml" className="hover:opacity-80 transition-opacity">
                Sơ đồ trang
              </a>
            </div>
          </div>
        </footer>
      </div>

      {/* MOBILE FLOATING BOTTOM TAB BAR */}
      <nav
        aria-label="Điều hướng nhanh"
        className="lg:hidden fixed bottom-3 left-1/2 -translate-x-1/2 z-40 glass-bar border border-[var(--ap-border-strong)] rounded-full px-2 py-1.5 shadow-xl flex items-center gap-1 max-w-[calc(100vw-24px)]"
      >
        <button
          type="button"
          onClick={() => handleNavClick('discover')}
          className={`flex flex-col items-center justify-center min-w-[72px] py-1.5 px-2.5 rounded-full text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
            activeNav === 'discover'
              ? 'bg-[var(--ap-blue-soft)] text-[var(--ap-blue)]'
              : 'text-[var(--ap-muted)]'
          }`}
        >
          <Compass className="w-4 h-4 mb-0.5" strokeWidth={2.1} />
          <span>Khám phá</span>
        </button>

        {mobileTopPlatforms.map((plat) => {
          const Icon = getTaxonomyIcon(plat.icon);
          const active = activeNav === plat.slug;
          return (
            <button
              key={plat.slug}
              type="button"
              onClick={() => handleNavClick(plat.slug)}
              className={`flex flex-col items-center justify-center min-w-[72px] py-1.5 px-2.5 rounded-full text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                active
                  ? 'bg-[var(--ap-blue-soft)] text-[var(--ap-blue)]'
                  : 'text-[var(--ap-muted)]'
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span>{plat.short_label || plat.name}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => handleNavClick('updates')}
          className={`flex flex-col items-center justify-center min-w-[72px] py-1.5 px-2.5 rounded-full text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
            activeNav === 'updates'
              ? 'bg-[var(--ap-blue-soft)] text-[var(--ap-blue)]'
              : 'text-[var(--ap-muted)]'
          }`}
        >
          <RefreshCw className="w-4 h-4 mb-0.5" strokeWidth={2.1} />
          <span>Cập nhật</span>
        </button>
      </nav>
    </div>
  );
}
