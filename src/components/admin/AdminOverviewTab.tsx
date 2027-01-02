import { Link, useOutletContext } from 'react-router-dom';
import { ArrowRight, Download, FolderKanban, HardDrive, Star, Users } from 'lucide-react';
import { AppIconSvg } from '@/components/AppIconSvg';
import { formatBytes, formatDate, platformLabel, projectStatusMeta } from '@/lib/format';
import type { AdminOutletContext } from './AdminLayout';

export function AdminOverviewTab() {
  const { overview } = useOutletContext<AdminOutletContext>();
  const { stats, appsAnalytics, recentReviews } = overview;

  const maxDownloads = Math.max(1, ...appsAnalytics.map((a) => a.total_downloads));
  const storagePct = Math.min(100, (stats.r2TotalBytes / stats.r2QuotaBytes) * 100);

  return (
    <div className="space-y-7">
      {/* 4-Column Flat KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[var(--ap-border)] border-y border-[var(--ap-border)]">
        <div className="py-4 pr-4">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--ap-muted)]">
            <Download className="w-3.5 h-3.5 text-[var(--ap-blue)]" />
            <span>Tổng lượt tải</span>
          </div>
          <div className="text-2xl sm:text-3xl font-bold tabular mt-1">
            {stats.totalDownloads.toLocaleString('vi-VN')}
          </div>
          <div className="text-xs text-[var(--ap-muted)] mt-0.5">
            Trên {stats.liveReleases} phiên bản sẵn sàng
          </div>
        </div>

        <div className="py-4 pl-4 lg:px-5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--ap-muted)]">
            <FolderKanban className="w-3.5 h-3.5 text-[var(--ap-blue)]" />
            <span>Ứng dụng</span>
          </div>
          <div className="text-2xl sm:text-3xl font-bold tabular mt-1">
            {stats.totalProjects}{' '}
            <span className="text-sm font-medium text-[var(--ap-muted)]">ứng dụng</span>
          </div>
          <div className="text-xs text-[var(--ap-muted)] mt-0.5">
            {stats.liveProjects} đang phát hành • {stats.totalReleases} phiên bản
          </div>
        </div>

        <div className="py-4 pr-4 lg:px-5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--ap-muted)]">
            <Users className="w-3.5 h-3.5 text-[var(--ap-blue)]" />
            <span>Người dùng Google</span>
          </div>
          <div className="text-2xl sm:text-3xl font-bold tabular mt-1">
            {stats.totalUsers.toLocaleString('vi-VN')}
          </div>
          <div className="text-xs text-[var(--ap-muted)] mt-0.5">
            <Link to="/admin/users" className="text-[var(--ap-blue)] hover:underline">
              Quản lý tài khoản ›
            </Link>
          </div>
        </div>

        <div className="py-4 pl-4 lg:pl-5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--ap-muted)]">
            <Star className="w-3.5 h-3.5 text-[var(--ap-blue)]" />
            <span>Đánh giá trung bình</span>
          </div>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl sm:text-3xl font-bold tabular">
              {stats.totalReviews > 0 ? stats.avgRating.toFixed(1).replace('.', ',') : '—'}
            </span>
            {stats.totalReviews > 0 ? (
              <Star className="w-4 h-4 fill-[var(--ap-blue)] text-[var(--ap-blue)]" />
            ) : null}
          </div>
          <div className="text-xs text-[var(--ap-muted)] mt-0.5 tabular">
            {stats.totalReviews.toLocaleString('vi-VN')} bài đánh giá
          </div>
        </div>
      </section>

      {/* Per-App Downloads & Ratings Table */}
      <section className="rounded-xl overflow-hidden border border-[var(--ap-border)] bg-[var(--ap-bg)]">
        <div className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ap-border)]">
          <div>
            <h2 className="text-base font-bold tight">Lượt tải &amp; Đánh giá theo từng ứng dụng</h2>
            <p className="text-[13px] text-[var(--ap-muted)] mt-0.5">
              Theo dõi hiệu suất phân phối và điểm hài lòng của người dùng cho từng sản phẩm.
            </p>
          </div>
          <Link
            to="/admin/projects"
            className="text-[13px] font-semibold text-[var(--ap-blue)] inline-flex items-center gap-1 hover:opacity-80"
          >
            <span>Quản lý dự án</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          {appsAnalytics.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--ap-muted)]">
              Chưa có ứng dụng nào trong hệ thống.
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-[var(--ap-card)] text-[var(--ap-muted)] border-b border-[var(--ap-border)]">
                  <th className="py-3 px-4 font-semibold">Ứng dụng</th>
                  <th className="py-3 px-4 font-semibold">Trạng thái</th>
                  <th className="py-3 px-4 font-semibold min-w-[200px]">Lượt tải</th>
                  <th className="py-3 px-4 font-semibold">Đánh giá</th>
                  <th className="py-3 px-4 font-semibold text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ap-border)]">
                {appsAnalytics.map((app) => {
                  const st = projectStatusMeta(app.status);
                  const dlPct = app.total_downloads > 0 ? Math.max(4, (app.total_downloads / maxDownloads) * 100) : 0;
                  return (
                    <tr key={app.id} className="hover:bg-[var(--ap-bg-alt)] transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <AppIconSvg
                            name={app.name}
                            slug={app.slug}
                            iconUrl={app.icon_url}
                            accentGradient={app.accent_gradient}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-[15px] text-[var(--ap-text)] truncate">
                              {app.name}
                            </div>
                            <div className="text-xs text-[var(--ap-muted)] tabular">
                              {platformLabel(app.platform)}
                              {app.latest_version ? ` • v${app.latest_version}` : ''} • {app.release_count} phiên bản
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className="text-xs font-semibold px-2.5 py-0.5 rounded-full"
                          style={{ background: st.bg, color: st.color }}
                        >
                          {st.label}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-between gap-2 text-xs tabular mb-1">
                          <span className="font-bold text-sm text-[var(--ap-text)]">
                            {app.total_downloads.toLocaleString('vi-VN')}
                          </span>
                          <span className="text-[var(--ap-muted)]">
                            {stats.totalDownloads > 0
                              ? `${Math.round((app.total_downloads / stats.totalDownloads) * 100)}%`
                              : '0%'}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-[var(--ap-card)] overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{ width: `${dlPct}%`, background: 'var(--ap-blue)' }}
                          />
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap tabular">
                        {app.review_count > 0 ? (
                          <div className="inline-flex items-center gap-1.5">
                            <span className="font-bold text-sm text-[var(--ap-text)]">
                              {app.avg_rating.toFixed(1).replace('.', ',')}
                            </span>
                            <Star className="w-3.5 h-3.5 fill-[var(--ap-blue)] text-[var(--ap-blue)]" />
                            <span className="text-xs text-[var(--ap-muted)]">
                              ({app.review_count})
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-[var(--ap-muted)]">Chưa có</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <Link
                          to={`/admin/reviews?project_id=${app.id}`}
                          className="text-xs font-semibold text-[var(--ap-blue)] hover:underline"
                        >
                          Xem đánh giá ›
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Bottom 2-Column: Recent Reviews + Storage Usage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Recent Reviews */}
        <section className="lg:col-span-8 rounded-xl overflow-hidden border border-[var(--ap-border)] bg-[var(--ap-bg)]">
          <div className="px-4 py-3.5 flex items-center justify-between gap-2 border-b border-[var(--ap-border)]">
            <h2 className="text-base font-bold tight">Đánh giá mới nhất</h2>
            <Link
              to="/admin/reviews"
              className="text-[13px] font-semibold text-[var(--ap-blue)] inline-flex items-center gap-1 hover:opacity-80"
            >
              <span>Xem tất cả</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentReviews.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--ap-muted)]">
              Chưa có bài đánh giá nào từ người dùng.
            </div>
          ) : (
            <div className="divide-y divide-[var(--ap-border)]">
              {recentReviews.map((rev) => (
                <div key={rev.id} className="px-4 py-3.5 flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[var(--ap-text)]">{rev.user_name}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-[var(--ap-blue-soft)] text-[var(--ap-blue)] font-semibold">
                        {rev.project_name}
                      </span>
                      <span className="inline-flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className={`w-3 h-3 ${
                              n <= rev.rating
                                ? 'fill-[var(--ap-blue)] text-[var(--ap-blue)]'
                                : 'text-[var(--ap-border-strong)]'
                            }`}
                          />
                        ))}
                      </span>
                    </div>
                    {rev.comment ? (
                      <p className="text-[13px] text-[var(--ap-muted)] line-clamp-2 [overflow-wrap:anywhere]">
                        {rev.comment}
                      </p>
                    ) : null}
                  </div>
                  <span className="text-xs tabular text-[var(--ap-muted)] shrink-0">
                    {formatDate(rev.created_at)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Storage Summary */}
        <section className="lg:col-span-4 rounded-xl border border-[var(--ap-border)] bg-[var(--ap-bg-alt)] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-sm font-bold">
              <HardDrive className="w-4 h-4 text-[var(--ap-blue)]" />
              <span>Dung lượng lưu trữ</span>
            </span>
            <Link to="/admin/files" className="text-xs font-semibold text-[var(--ap-blue)] hover:underline">
              Quản lý ›
            </Link>
          </div>

          <div>
            <div className="flex items-baseline justify-between text-xs tabular mb-1.5">
              <span className="text-lg font-bold text-[var(--ap-text)]">
                {stats.r2TotalBytes > 0 ? formatBytes(stats.r2TotalBytes) : '0 B'}
              </span>
              <span className="text-[var(--ap-muted)]">/ 10 GB • {stats.r2ObjectCount} tệp</span>
            </div>
            <div className="h-2 rounded-full bg-[var(--ap-border)] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.max(storagePct, stats.r2ObjectCount > 0 ? 3 : 0)}%`,
                  background: 'var(--ap-blue)',
                }}
              />
            </div>
          </div>

          <p className="text-xs text-[var(--ap-muted)] leading-relaxed">
            Bao gồm toàn bộ tệp cài đặt, biểu tượng, ảnh bìa và ảnh giao diện của các ứng dụng.
          </p>
        </section>
      </div>
    </div>
  );
}
