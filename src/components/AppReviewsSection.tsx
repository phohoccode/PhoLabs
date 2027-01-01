import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, Info, Monitor, Smartphone, Star, Tablet, Trash2 } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import type { ReviewDeviceType, ReviewsPayload } from '@/lib/types';
import { useUserAuth } from '@/context/UserAuthContext';
import { useToast } from '@/context/ToastContext';
import { GoogleGIcon } from '@/components/GoogleAuthButton';
import { UiButton } from '@/components/ui/UiButton';

interface AppReviewsSectionProps {
  projectSlug: string;
  projectName: string;
  defaultDevice?: ReviewDeviceType;
  onSummaryChange?: (summary: { average: number; total: number }) => void;
}

type DeviceFilter = 'all' | ReviewDeviceType;

const DEVICE_FILTERS: { id: DeviceFilter; label: string; icon?: typeof Smartphone }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'phone', label: 'Điện thoại', icon: Smartphone },
  { id: 'desktop', label: 'Máy tính', icon: Monitor },
  { id: 'tablet', label: 'Máy tính bảng', icon: Tablet },
];

const AVATAR_COLORS = ['#D84315', '#6A1B9A', '#00695C', '#1565C0', '#AD1457', '#2E7D32'];

function avatarColorFor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function formatVietnameseLongDate(iso: string): string {
  if (!iso) return '';
  const normalized = iso.includes('T') ? iso : iso.replace(' ', 'T') + 'Z';
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return iso;
  return `${date.getDate()} tháng ${date.getMonth() + 1}, ${date.getFullYear()}`;
}

export function AppReviewsSection({
  projectSlug,
  projectName,
  defaultDevice = 'phone',
  onSummaryChange,
}: AppReviewsSectionProps) {
  const { user, loginWithGoogle } = useUserAuth();
  const { showToast } = useToast();

  const [deviceFilter, setDeviceFilter] = useState<DeviceFilter>('all');
  const [data, setData] = useState<ReviewsPayload>({
    summary: { average: 0, total: 0, distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } },
    reviews: [],
    myReview: null,
  });
  const [loading, setLoading] = useState(true);

  const [composerOpen, setComposerOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [popStar, setPopStar] = useState(0);
  const [deviceType, setDeviceType] = useState<ReviewDeviceType>(defaultDevice);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadReviews = useCallback(
    async (filter: DeviceFilter) => {
      try {
        const res = await api.getProjectReviews(projectSlug, filter);
        setData(res);
        if (filter === 'all') {
          onSummaryChange?.({ average: res.summary.average, total: res.summary.total });
        }
        if (res.myReview) {
          setRating(res.myReview.rating);
          setDeviceType(res.myReview.device_type);
          setComment(res.myReview.comment);
        }
      } catch {
        // ignore transient error
      } finally {
        setLoading(false);
      }
    },
    [projectSlug, onSummaryChange]
  );

  useEffect(() => {
    loadReviews(deviceFilter);
  }, [deviceFilter, loadReviews, user?.id]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      loginWithGoogle();
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.submitProjectReview(projectSlug, {
        rating,
        device_type: deviceType,
        comment: comment.trim(),
      });
      setData(res);
      setDeviceFilter('all');
      onSummaryChange?.({ average: res.summary.average, total: res.summary.total });
      setComposerOpen(false);
      showToast('Đã lưu đánh giá của bạn', `Cảm ơn bạn đã đánh giá ${projectName}!`);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Không thể gửi đánh giá.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteMine = async () => {
    setDeleting(true);
    try {
      const res = await api.deleteMyReview(projectSlug);
      setData(res);
      setComment('');
      setRating(5);
      setComposerOpen(false);
      onSummaryChange?.({ average: res.summary.average, total: res.summary.total });
      showToast('Đã xóa bài đánh giá của bạn');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Không thể xóa đánh giá.');
    } finally {
      setDeleting(false);
    }
  };

  const handleVote = async (reviewId: number, helpful: boolean) => {
    if (!user) {
      showToast('Cần đăng nhập Google', 'Hãy đăng nhập bằng Google để bình chọn đánh giá hữu ích.');
      return;
    }
    try {
      const updated = await api.voteReview(reviewId, helpful);
      setData((prev) => ({
        ...prev,
        reviews: prev.reviews.map((r) =>
          r.id === reviewId
            ? { ...r, helpful_count: updated.helpful_count, user_vote: updated.user_vote }
            : r
        ),
      }));
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Không thể bình chọn.');
    }
  };

  const { summary, reviews, myReview } = data;
  const maxBucket = Math.max(
    1,
    summary.distribution[5],
    summary.distribution[4],
    summary.distribution[3],
    summary.distribution[2],
    summary.distribution[1]
  );

  return (
    <section id="reviews" className="pt-7 border-t border-[var(--ap-border)] scroll-mt-24">
      {/* Header matching Play Store Image 6 */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="inline-flex items-center gap-2">
          <h2 className="text-xl sm:text-2xl font-bold tight">Xếp hạng và đánh giá</h2>
          <ArrowRight className="w-5 h-5 text-[var(--ap-muted)]" />
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs text-[var(--ap-muted)]">
          <span>Điểm xếp hạng và bài đánh giá đã được xác minh qua Google</span>
          <Info className="w-3.5 h-3.5 shrink-0" />
        </span>
      </div>

      {/* Device filter pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar mb-6">
        {DEVICE_FILTERS.map(({ id, label, icon: Icon }) => {
          const active = deviceFilter === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setDeviceFilter(id)}
              className={`h-9 px-3.5 rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all border ${
                active
                  ? 'border-transparent bg-[var(--ap-blue-soft)] text-[var(--ap-blue)]'
                  : 'border-[var(--ap-border)] bg-transparent text-[var(--ap-muted)] hover:text-[var(--ap-text)] hover:border-[var(--ap-border-strong)]'
              }`}
            >
              {Icon ? <Icon className="w-3.5 h-3.5 shrink-0" /> : null}
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Play Store Rating Score + 5 Distribution Bars */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center mb-7">
        <div className="sm:col-span-4 flex flex-col items-start">
          <div className="text-5xl sm:text-[56px] leading-none font-bold tabular text-[var(--ap-text)]">
            {summary.total > 0 ? summary.average.toFixed(1).replace('.', ',') : '0,0'}
          </div>
          <div className="flex items-center gap-0.5 mt-2.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <Star
                key={n}
                className={`w-4 h-4 ${
                  n <= Math.round(summary.average)
                    ? 'fill-[var(--ap-blue)] text-[var(--ap-blue)]'
                    : 'text-[var(--ap-border-strong)]'
                }`}
              />
            ))}
          </div>
          <div className="text-xs text-[var(--ap-muted)] mt-1.5 tabular">
            {summary.total.toLocaleString('vi-VN')} bài đánh giá
          </div>
        </div>

        <div className="sm:col-span-8 space-y-2">
          {([5, 4, 3, 2, 1] as const).map((star) => {
            const count = summary.distribution[star];
            const pct = summary.total > 0 ? (count / maxBucket) * 100 : 0;
            return (
              <div key={star} className="flex items-center gap-3">
                <span className="w-3 text-xs font-semibold tabular text-[var(--ap-text)] shrink-0">
                  {star}
                </span>
                <div className="flex-1 h-2.5 rounded-full bg-[var(--ap-card)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500 ease-out"
                    style={{
                      width: `${count > 0 ? Math.max(4, pct) : 0}%`,
                      background: 'var(--ap-blue)',
                    }}
                  />
                </div>
                <span className="w-8 text-right text-xs tabular text-[var(--ap-muted)] shrink-0">
                  {count}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Write / Edit Review Bar */}
      <div className="rounded-2xl border border-[var(--ap-border)] bg-[var(--ap-bg-alt)] p-4 mb-7">
        {!user ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-bold text-[var(--ap-text)]">
                Chia sẻ trải nghiệm của bạn về {projectName}
              </div>
              <div className="text-xs text-[var(--ap-muted)] mt-0.5">
                Đăng nhập nhanh bằng tài khoản Google để chấm sao và gửi nhận xét.
              </div>
            </div>
            <button
              type="button"
              onClick={() => loginWithGoogle()}
              className="font-display h-10 px-4 rounded-full inline-flex items-center gap-2 text-sm font-semibold border border-[var(--ap-border-strong)] bg-[var(--ap-card-strong)] text-[var(--ap-text)] hover:bg-[var(--ap-card)] active:scale-[0.98] transition-all cursor-pointer shrink-0"
            >
              <GoogleGIcon className="w-4 h-4" />
              <span>Đăng nhập bằng Google</span>
            </button>
          </div>
        ) : !composerOpen ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {user.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt={user.name}
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 rounded-full object-cover shrink-0"
                />
              ) : (
                <span
                  className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold text-white shrink-0"
                  style={{ background: avatarColorFor(user.name) }}
                >
                  {user.name.slice(0, 1).toUpperCase()}
                </span>
              )}
              <div className="min-w-0">
                <div className="text-sm font-bold text-[var(--ap-text)] truncate">
                  {myReview ? 'Bạn đã đánh giá ứng dụng này' : `Đánh giá với tư cách ${user.name}`}
                </div>
                <div className="text-xs text-[var(--ap-muted)]">
                  {myReview
                    ? `${myReview.rating} sao • Bạn có thể chỉnh sửa hoặc xóa bất kỳ lúc nào.`
                    : 'Chọn số sao và chia sẻ cảm nhận thực tế cho cộng đồng.'}
                </div>
              </div>
            </div>
            <UiButton variant="primary" size="sm" onClick={() => setComposerOpen(true)}>
              {myReview ? 'Sửa đánh giá' : 'Viết đánh giá'}
            </UiButton>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 animate-fade-in">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => {
                  const filled = star <= (hoverRating || rating);
                  return (
                    <button
                      key={star}
                      type="button"
                      aria-label={`Chọn ${star} sao`}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => {
                        setRating(star);
                        setPopStar(star);
                        window.setTimeout(() => setPopStar(0), 280);
                      }}
                      className={`p-1 cursor-pointer transition-transform hover:scale-110 ${
                        popStar === star ? 'animate-star-pop' : ''
                      }`}
                    >
                      <Star
                        className={`w-7 h-7 transition-colors ${
                          filled
                            ? 'fill-[var(--ap-blue)] text-[var(--ap-blue)]'
                            : 'text-[var(--ap-border-strong)]'
                        }`}
                      />
                    </button>
                  );
                })}
                <span className="ml-2 text-sm font-bold tabular text-[var(--ap-text)]">
                  {rating} / 5 sao
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {(['phone', 'desktop', 'tablet'] as const).map((dev) => {
                  const label = dev === 'phone' ? 'Điện thoại' : dev === 'desktop' ? 'Máy tính' : 'Máy tính bảng';
                  const active = deviceType === dev;
                  return (
                    <button
                      key={dev}
                      type="button"
                      onClick={() => setDeviceType(dev)}
                      className={`h-8 px-3 rounded-full text-xs font-semibold cursor-pointer transition-colors border ${
                        active
                          ? 'border-transparent bg-[var(--ap-blue-soft)] text-[var(--ap-blue)]'
                          : 'border-[var(--ap-border)] bg-[var(--ap-card-strong)] text-[var(--ap-muted)]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={`Chia sẻ trải nghiệm của bạn khi dùng ${projectName}…`}
              className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none border border-[var(--ap-border)] bg-[var(--ap-card-strong)] text-[var(--ap-text)] placeholder:text-[var(--ap-muted)] focus:border-[var(--ap-blue)] transition-colors"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                {myReview ? (
                  <UiButton
                    type="button"
                    variant="danger"
                    size="sm"
                    icon={<Trash2 />}
                    disabled={deleting}
                    onClick={handleDeleteMine}
                  >
                    {deleting ? 'Đang xóa…' : 'Xóa đánh giá'}
                  </UiButton>
                ) : null}
              </div>

              <div className="flex items-center gap-2">
                <UiButton
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setComposerOpen(false)}
                >
                  Hủy
                </UiButton>
                <UiButton type="submit" variant="primary" size="sm" disabled={submitting}>
                  {submitting ? 'Đang gửi…' : myReview ? 'Cập nhật' : 'Đăng đánh giá'}
                </UiButton>
              </div>
            </div>
          </form>
        )}
      </div>

      {/* Reviews List */}
      {loading ? (
        <div className="py-8 text-center text-sm text-[var(--ap-muted)]">Đang tải đánh giá…</div>
      ) : reviews.length === 0 ? (
        <div className="py-8 text-center text-sm text-[var(--ap-muted)] border-t border-[var(--ap-border)]">
          Chưa có bài đánh giá nào cho bộ lọc này. Hãy là người đầu tiên chia sẻ trải nghiệm!
        </div>
      ) : (
        <div className="divide-y divide-[var(--ap-border)]">
          {reviews.map((rev) => {
            const initials = rev.user_name
              .split(/\s+/)
              .slice(0, 2)
              .map((w) => w[0] || '')
              .join('')
              .toUpperCase() || 'U';
            return (
              <article key={rev.id} className="py-5 first:pt-2 space-y-2.5 animate-fade-in">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {rev.user_avatar ? (
                      <img
                        src={rev.user_avatar}
                        alt={rev.user_name}
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 rounded-full object-cover shrink-0"
                      />
                    ) : (
                      <span
                        className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                        style={{ background: avatarColorFor(rev.user_name) }}
                      >
                        {initials}
                      </span>
                    )}
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-sm font-semibold text-[var(--ap-text)] truncate">
                        {rev.user_name}
                      </span>
                      {rev.is_owner ? (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[var(--ap-blue-soft)] text-[var(--ap-blue)] shrink-0">
                          Của bạn
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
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
                  <span className="text-xs text-[var(--ap-muted)] tabular">
                    {formatVietnameseLongDate(rev.updated_at || rev.created_at)}
                  </span>
                </div>

                {rev.comment ? (
                  <p className="text-sm leading-relaxed text-[var(--ap-text)] whitespace-pre-line">
                    {rev.comment}
                  </p>
                ) : null}

                {rev.helpful_count > 0 ? (
                  <div className="text-xs text-[var(--ap-muted)] tabular">
                    {rev.helpful_count.toLocaleString('vi-VN')} người thấy bài đánh giá này hữu ích
                  </div>
                ) : null}

                <div className="flex flex-wrap items-center gap-2.5 pt-0.5 text-xs text-[var(--ap-muted)]">
                  <span>Nội dung này có hữu ích cho bạn không?</span>
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleVote(rev.id, true)}
                      className={`h-7 px-3.5 rounded-full text-xs font-semibold border cursor-pointer active:scale-95 transition-all ${
                        rev.user_vote === 'yes'
                          ? 'border-transparent bg-[var(--ap-blue-soft)] text-[var(--ap-blue)]'
                          : 'border-[var(--ap-border-strong)] text-[var(--ap-text)] hover:bg-[var(--ap-bg-alt)]'
                      }`}
                    >
                      Có
                    </button>
                    <button
                      type="button"
                      onClick={() => handleVote(rev.id, false)}
                      className={`h-7 px-3.5 rounded-full text-xs font-semibold border cursor-pointer active:scale-95 transition-all ${
                        rev.user_vote === 'no'
                          ? 'border-transparent bg-[var(--ap-red-bg)] text-[var(--ap-red)]'
                          : 'border-[var(--ap-border-strong)] text-[var(--ap-text)] hover:bg-[var(--ap-bg-alt)]'
                      }`}
                    >
                      Không
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
