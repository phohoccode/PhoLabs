import { Compass, Github, LayoutGrid, MonitorSmartphone, Moon, RefreshCw, Search, Sun } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTheme } from '@/context/ThemeContext';
import { GoogleAuthButton } from '@/components/GoogleAuthButton';
import { PhoLabsLogo } from '@/components/PhoLabsLogo';
import { PwaInstallButton } from '@/components/PwaInstallButton';
import { UiInput } from '@/components/ui/UiInput';
import { getTaxonomyIcon } from '@/lib/taxonomyIcons';
import type { CategoryItem, PlatformItem } from '@/lib/types';

export type StoreNavKey = string;

export interface StoreMobileSearchConfig {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}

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
  mobileSearch?: StoreMobileSearchConfig;
  hasMobileSubBar?: boolean;
  topBar?: ReactNode;
  fullBleedTop?: ReactNode;
  children: ReactNode;
}

const FALLBACK_PLATFORMS: PlatformItem[] = [
  { id: 1, slug: 'ios', name: 'iPhone / iOS', short_label: 'iOS', icon: 'smartphone', sort_order: 1, is_visible: true },
  { id: 2, slug: 'macos', name: 'macOS', short_label: 'macOS', icon: 'laptop', sort_order: 2, is_visible: true },
  { id: 3, slug: 'windows', name: 'Windows', short_label: 'Windows', icon: 'monitor', sort_order: 3, is_visible: true },
  { id: 4, slug: 'android', name: 'Android', short_label: 'Android', icon: 'smartphone', sort_order: 4, is_visible: true },
  { id: 5, slug: 'web', name: 'Web', short_label: 'Web', icon: 'globe', sort_order: 5, is_visible: true },
  { id: 6, slug: 'cli', name: 'CLI', short_label: 'CLI', icon: 'terminal', sort_order: 6, is_visible: true },
];

const SIDEBAR_MAIN: { id: StoreNavKey; label: string; icon: typeof Compass }[] = [
  { id: 'discover', label: 'Khám phá', icon: Compass },
  { id: 'categories', label: 'Danh mục', icon: LayoutGrid },
  { id: 'updates', label: 'Cập nhật mới', icon: RefreshCw },
];

const MOBILE_BOTTOM_TABS: { id: StoreNavKey; label: string; icon: typeof Compass }[] = [
  { id: 'discover', label: 'Khám phá', icon: Compass },
  { id: 'devices', label: 'Thiết bị', icon: MonitorSmartphone },
  { id: 'categories', label: 'Danh mục', icon: LayoutGrid },
  { id: 'updates', label: 'Cập nhật', icon: RefreshCw },
];

export function StoreShell({
  siteName,
  githubUrl,
  footerText,
  activeNav,
  onSelectNav,
  platforms,
  activeCategory = 'all',
  projectCountByPlatform,
  hideEmptyPlatforms = false,
  mobileSearch,
  hasMobileSubBar = false,
  topBar,
  fullBleedTop,
  children,
}: StoreShellProps) {
  const { isDark, toggleTheme } = useTheme();
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const mobileSearchWrapRef = useRef<HTMLDivElement>(null);

  const isMobileSearchExpanded = Boolean(
    mobileSearch && (mobileSearchOpen || mobileSearch.value.trim().length > 0)
  );

  useEffect(() => {
    if (!mobileSearchOpen) return;
    const raf = requestAnimationFrame(() => {
      mobileSearchWrapRef.current?.querySelector('input')?.focus();
    });
    return () => cancelAnimationFrame(raf);
  }, [mobileSearchOpen]);

  const resolvedPlatforms = platforms && platforms.length > 0 ? platforms : FALLBACK_PLATFORMS;
  const visiblePlatforms = resolvedPlatforms.filter((p) => {
    if (!p.is_visible) return false;
    if (hideEmptyPlatforms && projectCountByPlatform) {
      const count = projectCountByPlatform[p.slug] ?? 0;
      return count > 0 || activeNav === p.slug;
    }
    return true;
  });

  const handleNavClick = (nav: StoreNavKey) => {
    if (onSelectNav) {
      onSelectNav(nav);
      return;
    }
    if (nav === 'updates') {
      window.location.href = '/?tab=updates';
    } else if (nav === 'categories') {
      window.location.href = '/?tab=categories';
    } else if (nav === 'devices') {
      window.location.href = '/?tab=devices';
    } else if (nav === 'discover') {
      window.location.href = '/';
    } else {
      window.location.href = `/?platform=${encodeURIComponent(nav)}`;
    }
  };

  const isPlatformNavActive =
    activeNav !== 'discover' &&
    activeNav !== 'categories' &&
    activeNav !== 'updates' &&
    activeNav !== 'devices';

  return (
    <div className="min-h-screen flex bg-[var(--ap-bg)] text-[var(--ap-text)]">
      {/* DESKTOP FIXED LEFT SIDEBAR */}
      <aside
        className="hidden lg:flex lg:flex-col lg:w-[236px] lg:shrink-0 lg:sticky lg:top-0 lg:h-screen border-r border-[var(--ap-border)] bg-[var(--ap-bg-alt)] px-3 py-3.5"
        aria-label="Danh mục kho ứng dụng"
      >
        {/* Brand + Theme Toggle */}
        <div className="flex items-center justify-between gap-2 px-1.5 pb-3 mb-2">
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
                const active =
                  id === 'categories'
                    ? activeNav === 'categories' ||
                      (activeNav === 'discover' && activeCategory !== 'all')
                    : id === 'discover'
                      ? activeNav === 'discover' && activeCategory === 'all'
                      : activeNav === id;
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
        </nav>

        {/* Bottom Utility Actions */}
        <div className="pt-2.5 mt-3 space-y-1">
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
        {/* MOBILE TOP BAR (Single row with expandable Search) */}
        <header
          className={`lg:hidden sticky top-0 z-30 glass-bar px-4 h-13 flex items-center justify-between gap-2 ${
            hasMobileSubBar ? '' : 'border-b border-[var(--ap-border)]'
          }`}
        >
          {isMobileSearchExpanded && mobileSearch ? (
            <div className="animate-fade-in flex items-center gap-2 w-full min-w-0">
              <div ref={mobileSearchWrapRef} className="flex-1 min-w-0">
                <UiInput
                  value={mobileSearch.value}
                  onValueChange={mobileSearch.onChange}
                  placeholder={mobileSearch.placeholder}
                  aria-label="Tìm kiếm"
                  start={<Search />}
                  className="w-full !rounded-full"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  mobileSearch.onChange('');
                  setMobileSearchOpen(false);
                }}
                className="text-sm font-semibold text-[var(--ap-blue)] px-1.5 py-1 cursor-pointer shrink-0 active:opacity-70 transition-opacity"
              >
                Hủy
              </button>
            </div>
          ) : (
            <>
              <a href="/" className="flex items-center gap-2 min-w-0">
                <PhoLabsLogo className="w-6.5 h-6.5 rounded-md" />
                <span className="font-display text-[15px] font-bold tight truncate">{siteName}</span>
              </a>

              <div className="flex items-center gap-1.5 shrink-0">
                {mobileSearch ? (
                  <button
                    type="button"
                    onClick={() => setMobileSearchOpen(true)}
                    aria-label="Tìm kiếm ứng dụng"
                    className="w-8 h-8 rounded-full flex items-center justify-center border border-[var(--ap-border)] bg-[var(--ap-card)] text-[var(--ap-text)] cursor-pointer shrink-0 active:scale-95 transition-transform"
                  >
                    <Search className="w-4 h-4" />
                  </button>
                ) : null}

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
            </>
          )}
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
          <div className="py-6 flex flex-wrap items-center justify-between gap-3">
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

      {/* MOBILE FLOATING BOTTOM TAB BAR (4 balanced tabs: Khám phá · Thiết bị · Danh mục · Cập nhật) */}
      <nav
        aria-label="Điều hướng nhanh"
        className="lg:hidden fixed bottom-3 left-1/2 -translate-x-1/2 z-40 glass-bar border border-[var(--ap-border-strong)] rounded-full px-2 py-1.5 shadow-xl flex items-center gap-1 max-w-[calc(100vw-24px)]"
      >
        {MOBILE_BOTTOM_TABS.map(({ id, label, icon: Icon }) => {
          const active =
            id === 'devices'
              ? activeNav === 'devices' || isPlatformNavActive
              : id === 'categories'
                ? activeNav === 'categories' ||
                  (activeNav === 'discover' && activeCategory !== 'all')
                : id === 'discover'
                  ? activeNav === 'discover' && activeCategory === 'all'
                  : activeNav === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleNavClick(id)}
              className={`flex flex-col items-center justify-center min-w-[72px] py-1.5 px-2.5 rounded-full text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                active
                  ? 'bg-[var(--ap-blue-soft)] text-[var(--ap-blue)]'
                  : 'text-[var(--ap-muted)]'
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" strokeWidth={2.1} />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
