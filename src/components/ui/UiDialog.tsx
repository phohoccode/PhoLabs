import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@ui-sdk/react/dialog';
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@ui-sdk/react/alert-dialog';
import { Button } from '@ui-sdk/react/button';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';

interface UiDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  headerActions?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  maxWidthClass?: string;
  fullscreen?: boolean;
  zIndexClass?: string;
}

export function UiDialog({
  open,
  onOpenChange,
  title,
  description,
  headerActions,
  footer,
  children,
  maxWidthClass = 'max-w-xl',
  fullscreen = false,
  zIndexClass = 'z-50',
}: UiDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogBackdrop className={`animate-dialog-backdrop fixed inset-0 ${zIndexClass} bg-black/50 backdrop-blur-[3px]`} />
      <DialogContent
        className={
          fullscreen
            ? `animate-fade-in fixed inset-0 ${zIndexClass} m-0 w-screen h-[100dvh] max-w-none max-h-none flex flex-col overflow-hidden bg-[var(--ap-bg)] text-[var(--ap-text)] outline-none`
            : `animate-dialog-content fixed inset-0 m-auto h-fit ${zIndexClass} w-[calc(100vw-2rem)] ${maxWidthClass} max-h-[88vh] flex flex-col overflow-hidden rounded-[22px] border border-[var(--ap-border-strong)] bg-[var(--ap-card-strong)] text-[var(--ap-text)] shadow-2xl outline-none`
        }
      >
        {/* Fixed Header */}
        <div
          className={`shrink-0 border-b border-[var(--ap-border)] bg-[var(--ap-card-strong)] ${
            fullscreen ? 'px-4 sm:px-6 py-3' : 'px-6 pt-5 pb-4'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {fullscreen ? (
                <DialogClose
                  aria-label="Đóng"
                  className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer bg-[var(--ap-card)] text-[var(--ap-muted)] hover:text-[var(--ap-text)] transition-colors shrink-0"
                >
                  <X className="w-4 h-4" />
                </DialogClose>
              ) : null}
              <div className="min-w-0">
                <DialogTitle className="text-base sm:text-lg font-bold tight truncate">
                  {title}
                </DialogTitle>
                {description ? (
                  <DialogDescription className="text-xs sm:text-[13px] text-[var(--ap-muted)] mt-0.5 truncate">
                    {description}
                  </DialogDescription>
                ) : null}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {headerActions}
              {!fullscreen ? (
                <DialogClose
                  aria-label="Đóng"
                  className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer bg-[var(--ap-card)] text-[var(--ap-muted)] hover:text-[var(--ap-text)] transition-colors shrink-0"
                >
                  <X className="w-4 h-4" />
                </DialogClose>
              ) : null}
            </div>
          </div>
        </div>

        {/* Scrollable Body (or custom split layout when fullscreen) */}
        {fullscreen ? (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">{children}</div>
        ) : (
          <div className="flex-1 min-h-0 overflow-y-auto px-6 py-5">{children}</div>
        )}

        {/* Optional Fixed Footer */}
        {footer ? (
          <div className="shrink-0 px-6 py-3.5 border-t border-[var(--ap-border)] bg-[var(--ap-bg-alt)]/70 flex items-center justify-end gap-2">
            {footer}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

interface UiAlertDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  cancelLabel?: string;
  confirmLabel?: string;
  confirmDisabled?: boolean;
  onConfirm: () => void;
}

export function UiAlertDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  cancelLabel = 'Hủy',
  confirmLabel = 'Xác nhận',
  confirmDisabled = false,
  onConfirm,
}: UiAlertDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogBackdrop className="animate-dialog-backdrop fixed inset-0 z-50 bg-black/55 backdrop-blur-[3px]" />
      <AlertDialogContent className="animate-dialog-content fixed inset-0 m-auto h-fit z-50 w-[calc(100vw-2rem)] max-w-md max-h-[85vh] flex flex-col overflow-hidden rounded-[22px] border border-[var(--ap-border-strong)] bg-[var(--ap-card-strong)] text-[var(--ap-text)] shadow-2xl outline-none">
        <div className="shrink-0 px-6 pt-5 pb-3">
          <AlertDialogTitle className="text-lg font-bold tight">{title}</AlertDialogTitle>
          {description ? (
            <AlertDialogDescription className="text-sm leading-relaxed text-[var(--ap-muted)] mt-2">
              {description}
            </AlertDialogDescription>
          ) : null}
        </div>
        {children ? (
          <div className="flex-1 min-h-0 overflow-y-auto px-6 py-2">{children}</div>
        ) : null}
        <div className="shrink-0 px-6 py-3.5 mt-2 border-t border-[var(--ap-border)] bg-[var(--ap-bg-alt)]/70 flex justify-end gap-2">
          <AlertDialogClose className="h-9 px-4 rounded-full text-sm font-semibold cursor-pointer bg-[var(--ap-card)] text-[var(--ap-text)] hover:opacity-85 transition">
            {cancelLabel}
          </AlertDialogClose>
          <Button
            type="button"
            disabled={confirmDisabled}
            onClick={onConfirm}
            className="h-9 px-5 rounded-full text-sm font-semibold text-white cursor-pointer bg-[#D93025] hover:opacity-90 disabled:opacity-50 transition"
          >
            {confirmLabel}
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
