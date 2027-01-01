import { useEffect, useState, type FormEvent } from 'react';
import { Bug, Lightbulb, MessageSquare, Send } from 'lucide-react';
import { UiDialog } from '@/components/ui/UiDialog';
import { UiButton } from '@/components/ui/UiButton';
import { UiInput } from '@/components/ui/UiInput';
import { UiTextarea } from '@/components/ui/UiTextarea';
import { api, ApiError } from '@/lib/api';
import { useUserAuth } from '@/context/UserAuthContext';
import { useToast } from '@/context/ToastContext';
import type { FeedbackCategory, Project } from '@/lib/types';

interface FeedbackDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: Project;
}

const CATEGORIES: { id: FeedbackCategory; label: string; icon: typeof Bug }[] = [
  { id: 'bug', label: 'Báo lỗi', icon: Bug },
  { id: 'suggestion', label: 'Góp ý tính năng', icon: Lightbulb },
  { id: 'other', label: 'Khác', icon: MessageSquare },
];

export function FeedbackDialog({ open, onOpenChange, project }: FeedbackDialogProps) {
  const { user } = useUserAuth();
  const { showToast } = useToast();

  const [category, setCategory] = useState<FeedbackCategory>('bug');
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setError('');
      if (user) {
        setSenderName((prev) => prev || user.name || '');
        setSenderEmail((prev) => prev || user.email || '');
      }
    }
  }, [open, user]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = message.trim();
    if (trimmed.length < 5) {
      setError('Vui lòng mô tả chi tiết hơn (tối thiểu 5 ký tự).');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await api.submitProjectFeedback(project.slug, {
        category,
        sender_name: senderName.trim(),
        sender_email: senderEmail.trim(),
        message: trimmed,
      });
      showToast(
        'Đã gửi phản hồi thành công',
        `Cảm ơn bạn đã đóng góp để cải thiện ${project.name}!`
      );
      setMessage('');
      setCategory('bug');
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không thể gửi góp ý. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <UiDialog
      open={open}
      onOpenChange={(next) => {
        if (!submitting) onOpenChange(next);
      }}
      title={`Báo lỗi & Góp ý — ${project.name}`}
      description="Phản hồi của bạn sẽ được gửi trực tiếp tới quản trị viên để xem xét và cải thiện ứng dụng."
      maxWidthClass="max-w-lg"
      footer={
        <>
          <UiButton
            type="button"
            variant="outline"
            size="md"
            disabled={submitting}
            onClick={() => onOpenChange(false)}
          >
            Hủy
          </UiButton>
          <UiButton
            type="submit"
            form="project-feedback-form"
            variant="primary"
            size="md"
            icon={<Send />}
            disabled={submitting}
          >
            {submitting ? 'Đang gửi…' : 'Gửi phản hồi'}
          </UiButton>
        </>
      }
    >
      <form id="project-feedback-form" onSubmit={handleSubmit} className="space-y-4 text-sm">
        {/* Category Switcher */}
        <div>
          <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">Loại phản hồi</label>
          <div className="grid grid-cols-3 gap-2">
            {CATEGORIES.map(({ id, label, icon: Icon }) => {
              const active = category === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setCategory(id)}
                  className={`h-10 px-2.5 rounded-xl text-xs sm:text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer border transition-all ${
                    active
                      ? 'border-transparent bg-[var(--ap-blue-soft)] text-[var(--ap-blue)]'
                      : 'border-[var(--ap-border)] bg-[var(--ap-card)] text-[var(--ap-muted)] hover:text-[var(--ap-text)] hover:border-[var(--ap-border-strong)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Message */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <label className="font-medium text-[var(--ap-muted)]">Nội dung chi tiết *</label>
            <span className="text-xs tabular text-[var(--ap-muted)]">{message.length}/2000</span>
          </div>
          <UiTextarea
            required
            rows={5}
            maxLength={2000}
            value={message}
            onValueChange={setMessage}
            placeholder={
              category === 'bug'
                ? 'Mô tả lỗi bạn gặp phải, thiết bị đang dùng và các bước để tái hiện…'
                : 'Chia sẻ ý tưởng hoặc tính năng bạn muốn ứng dụng bổ sung…'
            }
          />
        </div>

        {/* Optional Contact Info (auto-filled when Google signed in) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">
              Tên của bạn (tùy chọn)
            </label>
            <UiInput
              value={senderName}
              onValueChange={setSenderName}
              placeholder="VD: Minh Anh"
              maxLength={80}
            />
          </div>
          <div>
            <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">
              Email liên hệ (tùy chọn)
            </label>
            <UiInput
              type="email"
              value={senderEmail}
              onValueChange={setSenderEmail}
              placeholder="ban@example.com"
              maxLength={160}
            />
          </div>
        </div>

        {error ? (
          <div
            role="alert"
            className="px-3.5 py-2.5 rounded-xl text-[13px] font-medium"
            style={{ background: 'var(--ap-red-bg)', color: 'var(--ap-red)' }}
          >
            {error}
          </div>
        ) : null}
      </form>
    </UiDialog>
  );
}
