import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Bug,
  CheckCircle2,
  Eye,
  Lightbulb,
  MessageSquare,
  RotateCcw,
  Save,
  Search,
  Trash2,
} from 'lucide-react';
import { UiButton } from '@/components/ui/UiButton';
import { UiInput } from '@/components/ui/UiInput';
import { UiSelect } from '@/components/ui/UiSelect';
import { UiTextarea } from '@/components/ui/UiTextarea';
import { UiAlertDialog } from '@/components/ui/UiDialog';
import { api, ApiError } from '@/lib/api';
import type {
  AdminFeedbackItem,
  AdminFeedbackPayload,
  FeedbackCategory,
  FeedbackStatus,
} from '@/lib/types';
import { formatDate } from '@/lib/format';
import { useToast } from '@/context/ToastContext';
import type { AdminOutletContext } from './AdminLayout';

const STATUS_TABS: { id: 'all' | FeedbackStatus; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'new', label: 'Mới' },
  { id: 'reviewed', label: 'Đã xem' },
  { id: 'resolved', label: 'Đã xử lý' },
];

const CATEGORY_OPTIONS = [
  { value: 'all', label: 'Tất cả phân loại' },
  { value: 'bug', label: 'Báo lỗi' },
  { value: 'suggestion', label: 'Góp ý tính năng' },
  { value: 'other', label: 'Khác' },
];

function categoryMeta(cat: FeedbackCategory) {
  if (cat === 'bug') {
    return { label: 'Báo lỗi', bg: 'var(--ap-red-bg)', color: 'var(--ap-red)', icon: Bug };
  }
  if (cat === 'suggestion') {
    return {
      label: 'Góp ý tính năng',
      bg: 'var(--ap-blue-soft)',
      color: 'var(--ap-blue)',
      icon: Lightbulb,
    };
  }
  return {
    label: 'Khác',
    bg: 'var(--ap-card)',
    color: 'var(--ap-muted)',
    icon: MessageSquare,
  };
}

function statusMeta(st: FeedbackStatus) {
  if (st === 'new') {
    return { label: 'Mới', bg: 'var(--ap-amber-bg)', color: 'var(--ap-amber)' };
  }
  if (st === 'resolved') {
    return { label: 'Đã xử lý', bg: 'var(--ap-green-bg)', color: 'var(--ap-green)' };
  }
  return { label: 'Đã xem', bg: 'var(--ap-card)', color: 'var(--ap-muted)' };
}

export function AdminFeedbackTab() {
  const { refreshOverview } = useOutletContext<AdminOutletContext>();
  const { showToast } = useToast();

  const [projectId, setProjectId] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | FeedbackStatus>('all');
  const [query, setQuery] = useState('');

  const [data, setData] = useState<AdminFeedbackPayload>({
    counts: { total: 0, new: 0, reviewed: 0, resolved: 0 },
    items: [],
    projects: [],
  });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [editingNoteId, setEditingNoteId] = useState<number | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<AdminFeedbackItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadFeedback = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getAdminFeedback({
        project_id: projectId,
        category: categoryFilter,
        status: statusFilter,
        q: query,
      });
      setData(res);
    } catch {
      showToast('Không thể tải danh sách góp ý.');
    } finally {
      setLoading(false);
    }
  }, [projectId, categoryFilter, statusFilter, query, showToast]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadFeedback();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadFeedback]);

  const handleUpdateStatus = async (item: AdminFeedbackItem, nextStatus: FeedbackStatus) => {
    setBusyId(item.id);
    try {
      await api.updateAdminFeedback(item.id, { status: nextStatus });
      const label = statusMeta(nextStatus).label;
      showToast(`Đã chuyển góp ý sang "${label}"`);
      await Promise.all([loadFeedback(), refreshOverview()]);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Cập nhật trạng thái thất bại.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveNote = async (item: AdminFeedbackItem) => {
    setBusyId(item.id);
    try {
      await api.updateAdminFeedback(item.id, {
        admin_note: noteDraft.trim(),
        status: item.status === 'new' ? 'reviewed' : item.status,
      });
      showToast('Đã lưu ghi chú xử lý');
      setEditingNoteId(null);
      await Promise.all([loadFeedback(), refreshOverview()]);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Lưu ghi chú thất bại.');
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteAdminFeedback(deleteTarget.id);
      showToast('Đã xóa góp ý khỏi hệ thống');
      setDeleteTarget(null);
      await Promise.all([loadFeedback(), refreshOverview()]);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Xóa góp ý thất bại.');
    } finally {
      setDeleting(false);
    }
  };

  const { counts, items, projects } = data;
  const projectOptions = [
    { value: 'all', label: 'Tất cả ứng dụng' },
    ...projects.map((p) => ({ value: String(p.id), label: p.name })),
  ];

  return (
    <div className="space-y-6">
      {/* Status Tabs + Filter Toolbar */}
      <div className="rounded-xl border border-[var(--ap-border)] bg-[var(--ap-bg-alt)] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.id;
            const countVal =
              tab.id === 'all'
                ? counts.total
                : tab.id === 'new'
                  ? counts.new
                  : tab.id === 'reviewed'
                    ? counts.reviewed
                    : counts.resolved;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`h-9 px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer border transition-colors ${
                  active
                    ? 'border-transparent bg-[var(--ap-blue-soft)] text-[var(--ap-blue)]'
                    : 'border-[var(--ap-border)] bg-[var(--ap-card-strong)] text-[var(--ap-muted)] hover:text-[var(--ap-text)]'
                }`}
              >
                <span>{tab.label}</span>
                <span className="tabular opacity-80">({countVal})</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4">
            <UiSelect
              label="Lọc theo ứng dụng"
              value={projectId}
              onValueChange={(v) => setProjectId(v || 'all')}
              options={projectOptions}
            />
          </div>
          <div className="md:col-span-4">
            <UiSelect
              label="Phân loại"
              value={categoryFilter}
              onValueChange={(v) => setCategoryFilter(v || 'all')}
              options={CATEGORY_OPTIONS}
            />
          </div>
          <div className="md:col-span-4">
            <div className="text-[13px] font-medium text-[var(--ap-muted)] mb-1.5">Tìm nội dung</div>
            <UiInput
              value={query}
              onValueChange={setQuery}
              placeholder="Tên người gửi, nội dung…"
              start={<Search />}
            />
          </div>
        </div>
      </div>

      {/* Feedback List */}
      <div className="rounded-xl overflow-hidden border border-[var(--ap-border)] bg-[var(--ap-bg)]">
        <div className="px-4 py-3.5 border-b border-[var(--ap-border)] flex items-center justify-between gap-2">
          <h2 className="text-base font-bold">Danh sách báo lỗi &amp; góp ý ({items.length})</h2>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-[var(--ap-muted)]">Đang tải danh sách góp ý…</div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--ap-muted)]">
            Chưa có báo lỗi hoặc góp ý nào khớp bộ lọc hiện tại.
          </div>
        ) : (
          <div className="divide-y divide-[var(--ap-border)]">
            {items.map((item) => {
              const cat = categoryMeta(item.category);
              const CatIcon = cat.icon;
              const st = statusMeta(item.status);
              const isBusy = busyId === item.id;
              const isEditingNote = editingNoteId === item.id;

              return (
                <article
                  key={item.id}
                  className="px-4 py-4 space-y-3 hover:bg-[var(--ap-bg-alt)]/70 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full"
                          style={{ background: cat.bg, color: cat.color }}
                        >
                          <CatIcon className="w-3 h-3" />
                          <span>{cat.label}</span>
                        </span>
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[var(--ap-card)] text-[var(--ap-text)]">
                          {item.project_name}
                        </span>
                        <span
                          className="text-xs font-semibold px-2.5 py-0.5 rounded-full"
                          style={{ background: st.bg, color: st.color }}
                        >
                          {st.label}
                        </span>
                        <span className="text-xs tabular text-[var(--ap-muted)]">
                          • {formatDate(item.created_at)}
                        </span>
                      </div>

                      <p className="text-sm leading-relaxed text-[var(--ap-text)] whitespace-pre-line [overflow-wrap:anywhere]">
                        {item.message}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--ap-muted)]">
                        <span className="[overflow-wrap:anywhere]">
                          Người gửi:{' '}
                          <strong className="text-[var(--ap-text)]">
                            {item.sender_name || 'Ẩn danh'}
                          </strong>
                        </span>
                        {item.sender_email ? (
                          <a
                            href={`mailto:${item.sender_email}`}
                            className="text-[var(--ap-blue)] hover:underline break-all"
                          >
                            {item.sender_email}
                          </a>
                        ) : null}
                      </div>

                      {/* Optional Admin Internal Note */}
                      {isEditingNote ? (
                        <div className="pt-2 space-y-2 max-w-xl">
                          <UiTextarea
                            rows={2}
                            value={noteDraft}
                            onValueChange={setNoteDraft}
                            placeholder="Ghi chú hướng xử lý nội bộ…"
                          />
                          <div className="flex items-center gap-2">
                            <UiButton
                              type="button"
                              variant="primary"
                              size="sm"
                              icon={<Save />}
                              disabled={isBusy}
                              onClick={() => handleSaveNote(item)}
                            >
                              Lưu ghi chú
                            </UiButton>
                            <UiButton
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setEditingNoteId(null)}
                            >
                              Hủy
                            </UiButton>
                          </div>
                        </div>
                      ) : item.admin_note ? (
                        <div className="text-xs px-3 py-2 rounded-lg bg-[var(--ap-card)] text-[var(--ap-muted)] border border-[var(--ap-border)] max-w-xl [overflow-wrap:anywhere]">
                          <strong className="text-[var(--ap-text)]">Ghi chú quản trị:</strong>{' '}
                          {item.admin_note}
                        </div>
                      ) : null}
                    </div>

                    {/* Action Controls */}
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {item.status === 'new' ? (
                        <UiButton
                          variant="outline"
                          size="sm"
                          disabled={isBusy}
                          icon={<Eye />}
                          onClick={() => handleUpdateStatus(item, 'reviewed')}
                        >
                          Đã xem
                        </UiButton>
                      ) : null}

                      {item.status !== 'resolved' ? (
                        <UiButton
                          variant="soft"
                          size="sm"
                          disabled={isBusy}
                          icon={<CheckCircle2 />}
                          onClick={() => handleUpdateStatus(item, 'resolved')}
                        >
                          Đã xử lý
                        </UiButton>
                      ) : (
                        <UiButton
                          variant="outline"
                          size="sm"
                          disabled={isBusy}
                          icon={<RotateCcw />}
                          onClick={() => handleUpdateStatus(item, 'new')}
                        >
                          Mở lại
                        </UiButton>
                      )}

                      <UiButton
                        variant="outline"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => {
                          setEditingNoteId(isEditingNote ? null : item.id);
                          setNoteDraft(item.admin_note || '');
                        }}
                      >
                        {item.admin_note ? 'Sửa ghi chú' : 'Ghi chú'}
                      </UiButton>

                      <UiButton
                        variant="danger"
                        size="sm"
                        aria-label="Xóa góp ý"
                        className="w-8 !px-0"
                        icon={<Trash2 />}
                        onClick={() => setDeleteTarget(item)}
                      />
                    </div>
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
          if (!open && !deleting) setDeleteTarget(null);
        }}
        title="Xóa báo lỗi / góp ý này?"
        description={`Phản hồi từ "${deleteTarget?.sender_name || 'Ẩn danh'}" cho ứng dụng ${deleteTarget?.project_name ?? ''} sẽ bị gỡ vĩnh viễn.`}
        confirmLabel={deleting ? 'Đang xóa…' : 'Xác nhận xóa'}
        confirmDisabled={deleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
