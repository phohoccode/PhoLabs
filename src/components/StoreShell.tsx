import {
  Box,
  Compass,
  Copy,
  Github,
  Laptop,
  Monitor,
  Moon,
  RefreshCw,
  Smartphone,
  Sun,
  Terminal,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import { GoogleAuthButton } from '@/components/GoogleAuthButton';

export type StoreNavKey = 'discover' | 'ios' | 'macos' | 'windows' | 'web-cli' | 'updates';

interface StoreShellProps {
  siteName: string;
  githubUrl?: string;
  footerText: string;
  altStoreSourceUrl: string;
  activeNav: StoreNavKey;
  onSelectNav?: (nav: StoreNavKey) => void;
  topBar?: ReactNode;
  fullBleedTop?: ReactNode;
  children: ReactNode;
}

const SIDEBAR_MAIN: { id: StoreNavKey; label: string; icon: typeof Compass }[] = [
  { id: 'discover', label: 'Khám phá', icon: Compass },
  { id: 'updates', label: 'Cập nhật mới', icon: RefreshCw },
];

const SIDEBAR_PLATFORMS: { id: StoreNavKey; label: string; icon: typeof Smartphone }[] = [
  { id: 'ios', label: 'iPhone / iOS', icon: Smartphone },
  { id: 'macos', label: 'macOS', icon: Laptop },
  { id: 'windows', label: 'Windows', icon: Monitor },
  { id: 'web-cli', label: 'Web / CLI', icon: Terminal },
];

const MOBILE_TABS: { id: StoreNavKey; label: string; icon: typeof Compass }[] = [
  { id: 'discover', label: 'Khám phá', icon: Compass },
  { id: 'ios', label: 'iOS', icon: Smartphone },
  { id: 'macos', label: 'Mac & PC', icon: Laptop },
  { id: 'updates', label: 'Cập nhật', icon: RefreshCw },
];

export function StoreShell({
  siteName,
  githubUrl,
  footerText,
  altStoreSourceUrl,
  activeNav,
  onSelectNav,
  topBar,
  fullBleedTop,
  children,
}: StoreShellProps) {
  const { isDark, toggleTheme } = useTheme();
  const { showToast } = useToast();

  const handleNavClick = (nav: StoreNavKey) => {
    if (onSelectNav) {
      onSelectNav(nav);
      return;
    }
    if (nav === 'updates') {
      window.location.href = '/#releases';
    } else if (nav === 'discover') {
      window.location.href = '/';
    } else {
      window.location.href = `/?platform=${nav}`;
    }
  };

  const copyAltStore = () => {
    navigator.clipboard?.writeText(altStoreSourceUrl).catch(() => {});
    showToast('Đã sao chép AltStore Source', altStoreSourceUrl);
  };

  return (
    <div className="min-h-screen flex bg-[var(--ap-bg)] text-[var(--ap-text)]">
      {/* DESKTOP FIXED LEFT SIDEBAR */}
      <aside
        className="hidden lg:flex lg:flex-col lg:w-[228px] lg:shrink-0 lg:sticky lg:top-0 lg:h-screen border-r border-[var(--ap-border)] bg-[var(--ap-bg-alt)] px-3 py-3.5"
        aria-label="Danh mục kho ứng dụng"
      >
        {/* Brand + Theme Toggle */}
        <div className="flex items-center justify-between gap-2 px-1.5 pb-3.5 mb-3 border-b border-[var(--ap-border)]">
          <a href="/" className="flex items-center gap-2.5 min-w-0 group">
            <span
              className="w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0 transition-transform duration-200 group-hover:scale-105"
              style={{ background: 'var(--ap-blue)' }}
            >
              <Box className="w-4 h-4" strokeWidth={2.3} />
            </span>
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

        {/* Navigation Sections (Single Source of Truth on Desktop) */}
        <nav className="flex-1 space-y-5 overflow-y-auto no-scrollbar">
          <div>
            <div className="px-2.5 mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--ap-muted)]">
              Kho ứng dụng
            </div>
            <div className="space-y-0.5">
              {SIDEBAR_MAIN.map(({ id, label, icon: Icon }) => {
                const active = activeNav === id;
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
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="px-2.5 mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--ap-muted)]">
              Thiết bị &amp; Nền tảng
            </div>
            <div className="space-y-0.5">
              {SIDEBAR_PLATFORMS.map(({ id, label, icon: Icon }) => {
                const active = activeNav === id;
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
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </nav>

        {/* Bottom Utility Actions */}
        <div className="pt-2.5 mt-3 border-t border-[var(--ap-border)] space-y-0.5">
          <button
            type="button"
            onClick={copyAltStore}
            className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[13px] font-semibold cursor-pointer text-[var(--ap-text)] hover:bg-[var(--ap-card-strong)] transition-colors"
          >
            <span className="truncate">AltStore Source</span>
            <Copy className="w-3.5 h-3.5 shrink-0 text-[var(--ap-blue)]" />
          </button>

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
            <span
              className="w-6 h-6 rounded-lg flex items-center justify-center text-white shrink-0"
              style={{ background: 'var(--ap-blue)' }}
            >
              <Box className="w-3.5 h-3.5" strokeWidth={2.3} />
            </span>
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

        {/* OPTIONAL STICKY STORE TOOLBAR (Search + Google Account on Desktop, no duplicate platform tabs) */}
        {topBar}

        {/* OPTIONAL FULL-BLEED TOP HERO (e.g., CH Play Dark Detail Banner) */}
        {fullBleedTop}

        {/* PAGE CONTENT */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 animate-page-in">
          {children}
        </main>

        {/* CLEAN PUBLIC FOOTER */}
        <footer className="mt-auto py-6 px-4 sm:px-6 lg:px-8 text-[13px] border-t border-[var(--ap-border)] text-[var(--ap-muted)]">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <span>{footerText}</span>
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
              <a href="/source.json" className="hover:opacity-80 transition-opacity">
                AltStore Source
              </a>
              <a href="/sitemap.xml" className="hover:opacity-80 transition-opacity">
                Sitemap
              </a>
            </div>
          </div>
        </footer>
      </div>

      {/* MOBILE FLOATING BOTTOM TAB BAR */}
      <nav
        aria-label="Điều hướng nhanh"
        className="lg:hidden fixed bottom-3 left-1/2 -translate-x-1/2 z-40 glass-bar border border-[var(--ap-border-strong)] rounded-full px-2 py-1.5 shadow-xl flex items-center gap-1"
      >
        {MOBILE_TABS.map(({ id, label, icon: Icon }) => {
          const active =
            activeNav === id ||
            (id === 'macos' && (activeNav === 'windows' || activeNav === 'web-cli'));
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleNavClick(id)}
              className={`flex flex-col items-center justify-center min-w-[68px] py-1 px-2.5 rounded-full text-[11px] font-semibold cursor-pointer transition-colors ${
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
