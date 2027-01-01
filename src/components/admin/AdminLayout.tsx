import { useCallback, useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { FolderKanban, HardDrive, LogOut, Package, Settings } from 'lucide-react';
import { UiButton } from '@/components/ui/UiButton';
import { api, ApiError } from '@/lib/api';
import type { AdminOverview } from '@/lib/types';
import { formatBytes } from '@/lib/format';
import { Navbar } from '@/components/Navbar';
import { useToast } from '@/context/ToastContext';

export interface AdminOutletContext {
  overview: AdminOverview | null;
  refreshOverview: () => Promise<void>;
}

const TABS = [
  { to: '/admin/projects', label: 'Dự án', icon: FolderKanban },
  { to: '/admin/releases', label: 'Bản phát hành', icon: Package },
  { to: '/admin/r2', label: 'Quản lý tệp', icon: HardDrive },
  { to: '/admin/settings', label: 'Cài đặt Trang chủ', icon: Settings },
];

export function AdminLayout() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshOverview = useCallback(async () => {
    try {
      const data = await api.getAdminOverview();
      setOverview(data);
      document.title = `Admin — ${data.siteName}`;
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
        document.title = `Admin — ${data.siteName}`;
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

  const handleLogout = async () => {
    await api.logout().catch(() => {});
    showToast('Đã đăng xuất', 'Session cookie đã được xóa.');
    navigate('/admin/login', { replace: true });
  };

  if (loading || !overview) {
    return (
      <div className="min-h-screen flex flex-col bg-[var(--ap-bg)]">
        <Navbar siteName="PhoLabs" />
        <main className="flex-1 flex items-center justify-center text-xs text-[var(--ap-muted)]">
          Đang tải bảng quản trị…
        </main>
      </div>
    );
  }

  const r2Pct = Math.min(100, (overview.stats.r2TotalBytes / overview.stats.r2QuotaBytes) * 100);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--ap-bg)]">
      <Navbar siteName={overview.siteName} />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold"
                style={{ background: 'var(--ap-green-bg)', color: 'var(--ap-green)' }}
              >
                <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'var(--ap-green)' }} />
                <span>Admin</span>
              </span>
              <span className="text-[13px] font-medium text-[var(--ap-muted)]">
                Phiên làm việc: {overview.adminUser}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tight">Quản lý Ứng dụng &amp; Bản phát hành</h1>
          </div>

          <UiButton variant="outline" size="sm" icon={<LogOut />} onClick={handleLogout}>
            Đăng xuất
          </UiButton>
        </div>

        {/* Flat 3-Column KPI Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[var(--ap-border)] border-y border-[var(--ap-border)] mb-5">
          <div className="py-3.5 md:pr-5">
            <div className="text-xs font-medium text-[var(--ap-muted)]">Dung lượng lưu trữ</div>
            <div className="flex items-baseline justify-between gap-2 mt-0.5">
              <span className="text-[15px] font-bold">
                {overview.stats.r2TotalBytes > 0 ? formatBytes(overview.stats.r2TotalBytes) : '0 B'}
              </span>
              <span className="text-xs tabular text-[var(--ap-muted)]">
                / 10 GB · {overview.stats.r2ObjectCount} tệp
              </span>
            </div>
            <div className="h-1 rounded-full overflow-hidden mt-2 bg-[var(--ap-border)]">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${Math.max(r2Pct, overview.stats.r2ObjectCount > 0 ? 2 : 0)}%`,
                  background: 'var(--ap-blue)',
                }}
              />
            </div>
          </div>

          <div className="py-3.5 md:px-5">
            <div className="text-xs font-medium text-[var(--ap-muted)]">Tổng lượt tải xuống</div>
            <div className="flex items-baseline gap-2.5 mt-0.5">
              <span className="text-2xl font-bold tabular">
                {overview.stats.totalDownloads.toLocaleString('vi-VN')}
              </span>
              <span className="text-xs font-medium" style={{ color: 'var(--ap-green)' }}>
                Tải miễn phí trực tiếp
              </span>
            </div>
          </div>

          <div className="py-3.5 md:pl-5">
            <div className="text-xs font-medium text-[var(--ap-muted)]">Ứng dụng &amp; Phiên bản</div>
            <div className="text-2xl font-bold tabular mt-0.5">
              {overview.stats.totalProjects}{' '}
              <span className="text-[13px] font-medium text-[var(--ap-muted)]">ứng dụng</span> ·{' '}
              {overview.stats.totalReleases}{' '}
              <span className="text-[13px] font-medium text-[var(--ap-muted)]">phiên bản</span>
            </div>
            <div className="text-xs mt-0.5 tabular text-[var(--ap-muted)]">
              {overview.stats.liveProjects} đang phát hành • {overview.stats.liveReleases} bản sẵn sàng
            </div>
          </div>
        </div>

        {/* Flat Underline Navigation Tabs */}
        <nav className="flex flex-wrap items-center gap-1 border-b border-[var(--ap-border)] mb-5">
          {TABS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `px-3.5 py-2.5 -mb-px text-sm font-semibold inline-flex items-center gap-1.5 border-b-2 transition-colors ${
                  isActive
                    ? 'border-[var(--ap-blue)] text-[var(--ap-blue)]'
                    : 'border-transparent text-[var(--ap-muted)] hover:text-[var(--ap-text)]'
                }`
              }
            >
              <Icon className="w-4 h-4" strokeWidth={2} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <Outlet context={{ overview, refreshOverview } satisfies AdminOutletContext} />
      </main>
    </div>
  );
}
