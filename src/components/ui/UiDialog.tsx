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
import { X } from 'lucide-react';
import type { ReactNode } from 'react';

interface UiDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  maxWidthClass?: string;
}

export function UiDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  maxWidthClass = 'max-w-xl',
}: UiDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogBackdrop className="animate-dialog-backdrop fixed inset-0 z-50 bg-black/50 backdrop-blur-[3px]" />
      <DialogContent
        className={`animate-dialog-content fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 w-[min(94vw,100%)] ${maxWidthClass} max-h-[88vh] overflow-y-auto rounded-[22px] p-6 border border-[var(--ap-border-strong)] bg-[var(--ap-card-strong)] text-[var(--ap-text)] shadow-2xl outline-none`}
      >
        <div className="flex items-start justify-between gap-3 mb-1">
          <DialogTitle className="text-base font-bold tight">{title}</DialogTitle>
          <DialogClose
            aria-label="Đóng"
            className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer bg-[var(--ap-card)] text-[var(--ap-muted)] hover:text-[var(--ap-text)] transition-colors"
          >
            <X className="w-4 h-4" />
          </DialogClose>
        </div>
        {description ? (
          <DialogDescription className="text-xs text-[var(--ap-muted)] mb-4">
            {description}
          </DialogDescription>
        ) : null}
        {children}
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
      <AlertDialogContent className="animate-dialog-content fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 w-[min(92vw,26rem)] rounded-[22px] p-6 border border-[var(--ap-border-strong)] bg-[var(--ap-card-strong)] text-[var(--ap-text)] shadow-2xl outline-none">
        <AlertDialogTitle className="text-base font-bold tight">{title}</AlertDialogTitle>
        {description ? (
          <AlertDialogDescription className="text-xs leading-relaxed text-[var(--ap-muted)] mt-2">
            {description}
          </AlertDialogDescription>
        ) : null}
        {children ? <div className="my-4">{children}</div> : null}
        <div className="flex justify-end gap-2 mt-5">
          <AlertDialogClose className="h-9 px-4 rounded-full text-xs font-semibold cursor-pointer bg-[var(--ap-card)] text-[var(--ap-text)] hover:opacity-85 transition">
            {cancelLabel}
          </AlertDialogClose>
          <button
            type="button"
            disabled={confirmDisabled}
            onClick={onConfirm}
            className="h-9 px-5 rounded-full text-xs font-semibold text-white cursor-pointer bg-[#D93025] hover:opacity-90 disabled:opacity-50 transition"
          >
            {confirmLabel}
          </button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
