import { useCallback, useEffect, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { Search, Star, ThumbsUp, Trash2 } from 'lucide-react';
import { UiButton } from '@/components/ui/UiButton';
import { UiInput } from '@/components/ui/UiInput';
import { UiSelect } from '@/components/ui/UiSelect';
import { UiAlertDialog } from '@/components/ui/UiDialog';
import { api, ApiError } from '@/lib/api';
import type { AdminReviewItem, AdminReviewsPayload } from '@/lib/types';
import { formatDate } from '@/lib/format';
import { useToast } from '@/context/ToastContext';
import type { AdminOutletContext } from './AdminLayout';

const RATING_FILTERS = ['all', '5', '4', '3', '2', '1'] as const;

function deviceLabel(device: string): string {
  if (device === 'desktop') return 'Máy tính';
  if (device === 'tablet') return 'Máy tính bảng';
  return 'Điện thoại';
}

export function AdminReviewsTab() {
  const { refreshOverview } = useOutletContext<AdminOutletContext>();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [projectId, setProjectId] = useState<string>(searchParams.get('project_id') || 'all');
  const [ratingFilter, setRatingFilter] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [data, setData] = useState<AdminReviewsPayload>({
    summary: { average: 0, total: 0, distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } },
    reviews: [],
    projects: [],
  });
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<AdminReviewItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getAdminReviews({
        project_id: projectId,
        rating: ratingFilter,
        q: query,
      });
      setData(res);
    } catch {
      showToast('Không thể tải danh sách đánh giá.');
    } finally {
      setLoading(false);
    }
  }, [projectId, ratingFilter, query, showToast]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadReviews();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadReviews]);

  const handleProjectChange = (next: string | null) => {
    const val = next || 'all';
    setProjectId(val);
    if (val === 'all') {
      searchParams.delete('project_id');
    } else {
      searchParams.set('project_id', val);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteAdminReview(deleteTarget.id);
      showToast('Đã xóa bài đánh giá');
      setDeleteTarget(null);
      await Promise.all([loadReviews(), refreshOverview()]);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Xóa đánh giá thất bại.');
    } finally {
      setDeleting(false);
    }
  };

  const { summary, reviews, projects } = data;
  const maxBucket = Math.max(
    1,
    summary.distribution[5],
    summary.distribution[4],
    summary.distribution[3],
    summary.distribution[2],
    summary.distribution[1]
  );

  const projectOptions = [
    { value: 'all', label: 'Tất cả ứng dụng' },
    ...projects.map((p) => ({ value: String(p.id), label: p.name })),
  ];

  return (
    <div className="space-y-6">
      {/* Filter Toolbar + Rating Distribution Summary */}
      <div className="rounded-xl border border-[var(--ap-border)] bg-[var(--ap-bg-alt)] p-4 sm:p-5 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4">
            <UiSelect
              label="Lọc theo ứng dụng"
              value={projectId}
              onValueChange={handleProjectChange}
              options={projectOptions}
            />
          </div>

          <div className="md:col-span-5">
            <div className="text-[13px] font-medium text-[var(--ap-muted)] mb-1.5">Lọc theo số sao</div>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {RATING_FILTERS.map((rt) => {
                const active = ratingFilter === rt;
                return (
                  <button
                    key={rt}
                    type="button"
                    onClick={() => setRatingFilter(rt)}
                    className={`h-10 px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer border transition-colors ${
                      active
                        ? 'border-transparent bg-[var(--ap-blue-soft)] text-[var(--ap-blue)]'
                        : 'border-[var(--ap-border)] bg-[var(--ap-card-strong)] text-[var(--ap-muted)] hover:text-[var(--ap-text)]'
                    }`}
                  >
                    <span>{rt === 'all' ? 'Tất cả' : rt}</span>
                    {rt !== 'all' ? <Star className="w-3 h-3 fill-current" /> : null}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="md:col-span-3">
            <div className="text-[13px] font-medium text-[var(--ap-muted)] mb-1.5">Tìm nội dung</div>
            <UiInput
              value={query}
              onValueChange={setQuery}
              placeholder="Tên người dùng, nội dung…"
              start={<Search />}
            />
          </div>
        </div>

        {/* Summary Distribution */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center pt-4 border-t border-[var(--ap-border)]">
          <div className="sm:col-span-3 flex items-center gap-4">
            <div className="text-4xl font-bold tabular text-[var(--ap-text)]">
              {summary.total > 0 ? summary.average.toFixed(1).replace('.', ',') : '0,0'}
            </div>
            <div>
              <div className="flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className={`w-3.5 h-3.5 ${
                      n <= Math.round(summary.average)
                        ? 'fill-[var(--ap-blue)] text-[var(--ap-blue)]'
                        : 'text-[var(--ap-border-strong)]'
                    }`}
                  />
                ))}
              </div>
              <div className="text-xs text-[var(--ap-muted)] tabular mt-1">
                {summary.total.toLocaleString('vi-VN')} đánh giá
              </div>
            </div>
          </div>

          <div className="sm:col-span-9 grid grid-cols-5 gap-3">
            {([5, 4, 3, 2, 1] as const).map((star) => {
              const count = summary.distribution[star];
              const pct = summary.total > 0 ? (count / maxBucket) * 100 : 0;
              return (
                <div key={star} className="space-y-1">
                  <div className="flex items-center justify-between text-xs tabular">
                    <span className="font-semibold">{star}★</span>
                    <span className="text-[var(--ap-muted)]">{count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--ap-border)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${count > 0 ? Math.max(8, pct) : 0}%`,
                        background: 'var(--ap-blue)',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Reviews List */}
      <div className="rounded-xl overflow-hidden border border-[var(--ap-border)] bg-[var(--ap-bg)]">
        <div className="px-4 py-3.5 border-b border-[var(--ap-border)] flex items-center justify-between gap-2">
          <h2 className="text-base font-bold">Danh sách đánh giá ({reviews.length})</h2>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-[var(--ap-muted)]">Đang tải đánh giá…</div>
        ) : reviews.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--ap-muted)]">
            Không có bài đánh giá nào khớp bộ lọc hiện tại.
          </div>
        ) : (
          <div className="divide-y divide-[var(--ap-border)]">
            {reviews.map((rev) => {
              const initial = (rev.user_name || 'U').slice(0, 1).toUpperCase();
              return (
                <article
                  key={rev.id}
                  className="px-4 py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4 hover:bg-[var(--ap-bg-alt)] transition-colors"
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    {rev.user_avatar ? (
                      <img
                        src={rev.user_avatar}
                        alt={rev.user_name}
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 rounded-full object-cover shrink-0 mt-0.5"
                      />
                    ) : (
                      <span className="w-9 h-9 rounded-full bg-[var(--ap-blue)] text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {initial}
                      </span>
                    )}

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-[var(--ap-text)] [overflow-wrap:anywhere]">
                          {rev.user_name}
                        </span>
                        {rev.user_email ? (
                          <span className="text-xs text-[var(--ap-muted)] break-all">{rev.user_email}</span>
                        ) : null}
                        <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[var(--ap-blue-soft)] text-[var(--ap-blue)]">
                          {rev.project_name}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-[var(--ap-card)] text-[var(--ap-muted)]">
                          {deviceLabel(rev.device_type)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <Star
                              key={n}
                              className={`w-3.5 h-3.5 ${
                                n <= rev.rating
                                  ? 'fill-[var(--ap-blue)] text-[var(--ap-blue)]'
                                  : 'text-[var(--ap-border-strong)]'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-xs tabular text-[var(--ap-muted)]">
                          {formatDate(rev.updated_at || rev.created_at)}
                        </span>
                        {rev.helpful_count > 0 ? (
                          <span className="inline-flex items-center gap-1 text-xs tabular text-[var(--ap-muted)]">
                            <ThumbsUp className="w-3 h-3" />
                            <span>{rev.helpful_count} hữu ích</span>
                          </span>
                        ) : null}
                      </div>

                      {rev.comment ? (
                        <p className="text-sm leading-relaxed text-[var(--ap-text)] whitespace-pre-line [overflow-wrap:anywhere]">
                          {rev.comment}
                        </p>
                      ) : (
                        <p className="text-xs italic text-[var(--ap-muted)]">Chỉ chấm sao, không có bình luận.</p>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 self-end sm:self-start">
                    <UiButton
                      variant="danger"
                      size="sm"
                      icon={<Trash2 />}
                      onClick={() => setDeleteTarget(rev)}
                    >
                      Xóa
                    </UiButton>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <UiAlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Xóa bài đánh giá này?"
        description={`Đánh giá ${deleteTarget?.rating ?? ''}★ của ${deleteTarget?.user_name ?? ''} cho ứng dụng ${deleteTarget?.project_name ?? ''} sẽ bị gỡ vĩnh viễn.`}
        confirmLabel={deleting ? 'Đang xóa…' : 'Xác nhận xóa'}
        confirmDisabled={deleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
