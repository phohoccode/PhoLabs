import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Search, Star, Trash2 } from 'lucide-react';
import { UiButton } from '@/components/ui/UiButton';
import { UiInput } from '@/components/ui/UiInput';
import { UiAlertDialog } from '@/components/ui/UiDialog';
import { api, ApiError } from '@/lib/api';
import type { AdminUserItem } from '@/lib/types';
import { formatDate } from '@/lib/format';
import { useToast } from '@/context/ToastContext';
import type { AdminOutletContext } from './AdminLayout';

export function AdminUsersTab() {
  const { refreshOverview } = useOutletContext<AdminOutletContext>();
  const { showToast } = useToast();

  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<AdminUserItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadUsers = useCallback(
    async (q: string) => {
      setLoading(true);
      try {
        const res = await api.getAdminUsers(q);
        setUsers(res.users);
      } catch {
        showToast('Không thể tải danh sách người dùng.');
      } finally {
        setLoading(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadUsers(query);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [query, loadUsers]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteAdminUser(deleteTarget.id);
      showToast(`Đã xóa người dùng ${deleteTarget.name}`);
      setDeleteTarget(null);
      await Promise.all([loadUsers(query), refreshOverview()]);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Xóa người dùng thất bại.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl overflow-hidden border border-[var(--ap-border)] bg-[var(--ap-bg)]">
        <div className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ap-border)]">
          <div>
            <h2 className="text-base font-bold">Người dùng Google ({users.length})</h2>
            <p className="text-[13px] mt-0.5 text-[var(--ap-muted)]">
              Danh sách tài khoản đã đăng nhập bằng Google để đánh giá ứng dụng.
            </p>
          </div>
          <div className="w-full sm:w-72">
            <UiInput
              value={query}
              onValueChange={setQuery}
              placeholder="Tìm theo tên hoặc email…"
              aria-label="Tìm người dùng"
              start={<Search />}
              size="sm"
              className="!rounded-full"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-8 text-center text-sm text-[var(--ap-muted)]">Đang tải người dùng…</div>
          ) : users.length === 0 ? (
            <div className="p-10 text-center text-sm text-[var(--ap-muted)]">
              {query.trim() ? 'Không tìm thấy người dùng nào phù hợp.' : 'Chưa có người dùng nào đăng nhập.'}
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-[var(--ap-card)] text-[var(--ap-muted)] border-b border-[var(--ap-border)]">
                  <th className="py-3 px-4 font-semibold">Người dùng</th>
                  <th className="py-3 px-4 font-semibold">Email</th>
                  <th className="py-3 px-4 font-semibold">Đánh giá đã viết</th>
                  <th className="py-3 px-4 font-semibold">Điểm TB</th>
                  <th className="py-3 px-4 font-semibold">Ngày tham gia</th>
                  <th className="py-3 px-4 font-semibold text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ap-border)]">
                {users.map((u) => {
                  const initial = (u.name || 'U').slice(0, 1).toUpperCase();
                  return (
                    <tr key={u.id} className="hover:bg-[var(--ap-bg-alt)] transition-colors">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          {u.avatar_url ? (
                            <img
                              src={u.avatar_url}
                              alt={u.name}
                              referrerPolicy="no-referrer"
                              className="w-8 h-8 rounded-full object-cover shrink-0"
                            />
                          ) : (
                            <span className="w-8 h-8 rounded-full bg-[var(--ap-blue)] text-white text-xs font-bold flex items-center justify-center shrink-0">
                              {initial}
                            </span>
                          )}
                          <span className="font-bold text-[var(--ap-text)]">{u.name}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-[var(--ap-muted)]">{u.email || '—'}</td>
                      <td className="py-3.5 px-4 tabular font-semibold">
                        {u.review_count.toLocaleString('vi-VN')}
                      </td>
                      <td className="py-3.5 px-4 tabular">
                        {u.review_count > 0 ? (
                          <span className="inline-flex items-center gap-1 font-semibold">
                            <span>{u.avg_rating.toFixed(1).replace('.', ',')}</span>
                            <Star className="w-3.5 h-3.5 fill-[var(--ap-blue)] text-[var(--ap-blue)]" />
                          </span>
                        ) : (
                          <span className="text-[var(--ap-muted)]">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 tabular text-[var(--ap-muted)] whitespace-nowrap">
                        {formatDate(u.created_at)}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <UiButton
                          variant="danger"
                          size="sm"
                          aria-label={`Xóa ${u.name}`}
                          className="w-8 !px-0"
                          icon={<Trash2 />}
                          onClick={() => setDeleteTarget(u)}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <UiAlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={`Xóa tài khoản “${deleteTarget?.name ?? ''}”?`}
        description="Tài khoản này và toàn bộ bài đánh giá liên quan sẽ bị xóa vĩnh viễn khỏi hệ thống."
        confirmLabel={deleting ? 'Đang xóa…' : 'Xác nhận xóa'}
        confirmDisabled={deleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
