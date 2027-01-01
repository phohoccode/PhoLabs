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
  { to: '/admin/releases', label: 'Releases & R2', icon: Package },
  { to: '/admin/r2', label: 'R2 Explorer', icon: HardDrive },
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
        <Navbar siteName="ipa.phodev.xyz" />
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

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-7">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold"
                style={{ background: 'var(--ap-green-bg)', color: 'var(--ap-green)' }}
              >
                <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'var(--ap-green)' }} />
                <span>Admin</span>
              </span>
              <span className="text-xs font-medium text-[var(--ap-muted)]">
                Phiên làm việc: {overview.adminUser}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tight">Quản lý Dự án &amp; Cloudflare R2</h1>
          </div>

          <UiButton variant="outline" size="md" icon={<LogOut />} onClick={handleLogout}>
            Đăng xuất
          </UiButton>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="rounded-2xl p-5 border border-[var(--ap-border)] bg-[var(--ap-card-strong)]">
            <div className="text-xs font-medium mb-1 text-[var(--ap-muted)]">Bucket Cloudflare R2</div>
            <div className="text-base font-bold font-mono">{overview.bucketName}</div>
            <div className="h-1.5 rounded-full overflow-hidden mt-3 mb-2 bg-[var(--ap-border)]">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${Math.max(r2Pct, overview.stats.r2ObjectCount > 0 ? 2 : 0)}%`,
                  background: 'var(--ap-blue)',
                }}
              />
            </div>
            <div className="text-xs tabular text-[var(--ap-muted)]">
              {overview.stats.r2TotalBytes > 0 ? formatBytes(overview.stats.r2TotalBytes) : '0 B'} / 10 GB Free •{' '}
              {overview.stats.r2ObjectCount} object
            </div>
          </div>

          <div className="rounded-2xl p-5 border border-[var(--ap-border)] bg-[var(--ap-card-strong)]">
            <div className="text-xs font-medium mb-1 text-[var(--ap-muted)]">Tổng lượt tải từ R2</div>
            <div className="text-2xl font-bold tabular">
              {overview.stats.totalDownloads.toLocaleString('vi-VN')}
            </div>
            <div className="text-xs mt-1.5" style={{ color: 'var(--ap-green)' }}>
              Phí băng thông egress: 0đ
            </div>
          </div>

          <div className="rounded-2xl p-5 border border-[var(--ap-border)] bg-[var(--ap-card-strong)]">
            <div className="text-xs font-medium mb-1 text-[var(--ap-muted)]">Dự án &amp; Phiên bản (D1)</div>
            <div className="text-2xl font-bold tabular">
              {overview.stats.totalProjects}{' '}
              <span className="text-sm font-medium text-[var(--ap-muted)]">dự án</span> ·{' '}
              {overview.stats.totalReleases}{' '}
              <span className="text-sm font-medium text-[var(--ap-muted)]">releases</span>
            </div>
            <div className="text-xs mt-1.5 tabular text-[var(--ap-muted)]">
              {overview.stats.liveProjects} dự án Live • {overview.stats.liveReleases} bản sẵn sàng
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl mb-6 border border-[var(--ap-border)] bg-[var(--ap-card)]">
          {TABS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-all ${
                  isActive
                    ? 'bg-[var(--ap-card-strong)] text-[var(--ap-text)] shadow-xs'
                    : 'text-[var(--ap-muted)] hover:text-[var(--ap-text)]'
                }`
              }
            >
              <Icon className="w-3.5 h-3.5" strokeWidth={2} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <Outlet context={{ overview, refreshOverview } satisfies AdminOutletContext} />
      </main>
    </div>
  );
}
