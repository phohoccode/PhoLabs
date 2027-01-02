import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ExternalLink,
  FolderKanban,
  HardDrive,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Moon,
  Package,
  Settings,
  Star,
  Sun,
  Tags,
  Users,
  X,
} from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import type { AdminOverview } from '@/lib/types';
import { PhoLabsLogo } from '@/components/PhoLabsLogo';
import { PwaInstallButton } from '@/components/PwaInstallButton';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';

export interface AdminOutletContext {
  overview: AdminOverview;
  refreshOverview: () => Promise<void>;
}

interface NavSection {
  title: string;
  items: {
    to: string;
    label: string;
    icon: typeof LayoutDashboard;
    end?: boolean;
  }[];
}

const NAV_SECTIONS: NavSection[] = [
  {
    title: 'Điều hành',
    items: [
      { to: '/admin', label: 'Tổng quan', icon: LayoutDashboard, end: true },
      { to: '/admin/projects', label: 'Dự án', icon: FolderKanban },
      { to: '/admin/taxonomy', label: 'Danh mục & Nền tảng', icon: Tags },
      { to: '/admin/releases', label: 'Bản phát hành', icon: Package },
    ],
  },
  {
    title: 'Cộng đồng',
    items: [
      { to: '/admin/users', label: 'Người dùng', icon: Users },
      { to: '/admin/reviews', label: 'Đánh giá', icon: Star },
      { to: '/admin/feedback', label: 'Góp ý', icon: MessageSquareText },
    ],
  },
  {
    title: 'Hệ thống',
    items: [
      { to: '/admin/files', label: 'Quản lý tệp', icon: HardDrive },
      { to: '/admin/settings', label: 'Cài đặt', icon: Settings },
    ],
  },
];

const ROUTE_TITLES: Record<string, string> = {
  '/admin': 'Tổng quan',
  '/admin/projects': 'Quản lý Dự án',
  '/admin/taxonomy': 'Danh mục & Nền tảng',
  '/admin/releases': 'Quản lý Bản phát hành',
  '/admin/users': 'Quản lý Người dùng',
  '/admin/reviews': 'Quản lý Đánh giá',
  '/admin/feedback': 'Quản lý Báo lỗi & Góp ý',
  '/admin/files': 'Quản lý Tệp lưu trữ',
  '/admin/settings': 'Cài đặt Trang chủ',
};

export function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isDark, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const refreshOverview = useCallback(async () => {
    try {
      const data = await api.getAdminOverview();
      setOverview(data);
      document.title = `Quản trị — ${data.siteName}`;
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        navigate('/admin/login', { replace: true });
      }
    }
  }, [navigate]);

  useEffect(() => {
    let active = true;
    api
      .getAdminOverview()
      .then((data) => {
        if (!active) return;
        setOverview(data);
        document.title = `Quản trị — ${data.siteName}`;
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError && err.status === 401) {
          navigate('/admin/login', { replace: true });
        } else {
          showToast('Không thể tải dữ liệu quản trị.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [navigate, showToast]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    await api.logout().catch(() => {});
    showToast('Đã đăng xuất', 'Bạn đã đăng xuất khỏi khu vực quản trị.');
    navigate('/admin/login', { replace: true });
  };

  if (loading || !overview) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-[var(--ap-bg)] text-[var(--ap-muted)]">
        <PhoLabsLogo className="w-10 h-10 rounded-xl animate-pulse" />
        <div className="text-sm">Đang tải bảng quản trị…</div>
      </div>
    );
  }

  const pageTitle = ROUTE_TITLES[location.pathname] ?? 'Bảng quản trị';

  const renderSidebarContent = (showClose = false) => (
    <>
      {/* Brand + Theme Toggle (+ Close button on mobile drawer) */}
      <div className="flex items-center justify-between gap-2 px-1.5 pb-3.5 mb-3 border-b border-[var(--ap-border)]">
        <Link to="/admin" className="flex items-center gap-2.5 min-w-0">
          <PhoLabsLogo className="w-8 h-8 rounded-lg" />
          <div className="min-w-0">
            <div className="font-display text-[15px] font-bold tight truncate leading-tight">
              {overview.siteName}
            </div>
            <div className="text-[11px] font-semibold text-[var(--ap-blue)]">Quản trị</div>
          </div>
        </Link>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
            title={isDark ? 'Giao diện sáng' : 'Giao diện tối'}
            className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer text-[var(--ap-muted)] hover:text-[var(--ap-text)] hover:bg-[var(--ap-card-strong)] transition-colors"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {showClose ? (
            <button
              type="button"
              aria-label="Đóng menu"
              onClick={() => setMobileMenuOpen(false)}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--ap-muted)] hover:text-[var(--ap-text)] hover:bg-[var(--ap-card-strong)] cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Navigation Sections */}
      <nav className="flex-1 space-y-5 overflow-y-auto no-scrollbar">
        {NAV_SECTIONS.map((section) => (
          <div key={section.title}>
            <div className="px-2.5 mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--ap-muted)]">
              {section.title}
            </div>
            <div className="space-y-0.5">
              {section.items.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl text-sm font-semibold transition-all duration-150 ${
                      isActive
                        ? 'bg-[var(--ap-blue-soft)] text-[var(--ap-blue)]'
                        : 'text-[var(--ap-muted)] hover:bg-[var(--ap-card-strong)] hover:text-[var(--ap-text)]'
                    }`
                  }
                >
                  <span className="inline-flex items-center gap-2.5 truncate">
                    <Icon className="w-4 h-4 shrink-0" strokeWidth={2} />
                    <span className="truncate">{label}</span>
                  </span>
                  {to === '/admin/users' && overview.stats.totalUsers > 0 ? (
                    <span className="text-[11px] font-bold tabular px-1.5 py-0.5 rounded-full bg-[var(--ap-card)] text-[var(--ap-muted)]">
                      {overview.stats.totalUsers}
                    </span>
                  ) : null}
                  {to === '/admin/reviews' && overview.stats.totalReviews > 0 ? (
                    <span className="text-[11px] font-bold tabular px-1.5 py-0.5 rounded-full bg-[var(--ap-card)] text-[var(--ap-muted)]">
                      {overview.stats.totalReviews}
                    </span>
                  ) : null}
                  {to === '/admin/feedback' && overview.stats.newFeedbackCount > 0 ? (
                    <span className="text-[11px] font-bold tabular px-1.5 py-0.5 rounded-full bg-[var(--ap-blue)] text-white">
                      {overview.stats.newFeedbackCount}
                    </span>
                  ) : null}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom Utility & Account */}
      <div className="pt-3 mt-3 border-t border-[var(--ap-border)] space-y-1.5">
        <PwaInstallButton label="Cài PhoLabs Quản trị" />

        <a
          href="/"
          className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[13px] font-semibold text-[var(--ap-muted)] hover:text-[var(--ap-text)] hover:bg-[var(--ap-card-strong)] transition-colors"
        >
          <span>Xem Trang chủ</span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
        </a>

        <div className="flex items-center justify-between gap-2 px-2.5 pt-2 mt-1 border-t border-[var(--ap-border)]">
          <div className="min-w-0">
            <div className="text-xs font-bold text-[var(--ap-text)] truncate">{overview.adminUser}</div>
            <div className="text-[11px] text-[var(--ap-muted)]">Quản trị viên</div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Đăng xuất"
            aria-label="Đăng xuất"
            className="h-8 px-2.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ap-red)] hover:bg-[var(--ap-red-bg)] cursor-pointer transition-colors shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Thoát</span>
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen flex bg-[var(--ap-bg)] text-[var(--ap-text)]">
      {/* DESKTOP FIXED LEFT SIDEBAR */}
      <aside
        aria-label="Điều hướng quản trị"
        className="hidden lg:flex lg:flex-col lg:w-[244px] lg:shrink-0 lg:sticky lg:top-0 lg:h-screen border-r border-[var(--ap-border)] bg-[var(--ap-bg-alt)] px-3.5 py-4"
      >
        {renderSidebarContent(false)}
      </aside>

      {/* MOBILE DRAWER */}
      {mobileMenuOpen ? (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="animate-dialog-backdrop fixed inset-0 bg-black/50 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-[264px] max-w-[82vw] h-full flex flex-col bg-[var(--ap-bg-alt)] border-r border-[var(--ap-border)] px-3.5 py-4 shadow-2xl">
            {renderSidebarContent(true)}
          </aside>
        </div>
      ) : null}

      {/* MAIN CONTENT COLUMN */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-20 glass-bar border-b border-[var(--ap-border)] px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Mở menu quản trị"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden w-9 h-9 rounded-xl flex items-center justify-center border border-[var(--ap-border)] bg-[var(--ap-card)] text-[var(--ap-text)] cursor-pointer shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="text-lg sm:text-xl font-bold tight truncate">{pageTitle}</h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href="/"
              className="lg:hidden h-8 px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1 border border-[var(--ap-border)] bg-[var(--ap-card)] text-[var(--ap-text)]"
            >
              <span>Trang chủ</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </header>

        {/* Active Route View */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 animate-page-in">
          <Outlet context={{ overview, refreshOverview } satisfies AdminOutletContext} />
        </main>
      </div>
    </div>
  );
}
