import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastRegion,
  ToastTitle,
  toast,
} from '@ui-sdk/react/toast';
import { X } from 'lucide-react';

export { toast };

export function UiToaster() {
  return (
    <ToastRegion
      side="top"
      align="end"
      aria-label="Thông báo"
      className="fixed top-4 right-4 z-[60] flex flex-col gap-2 w-[min(22rem,calc(100vw-2rem))] pointer-events-none"
    >
      {(item) => (
        <Toast
          key={item.id}
          className="animate-toast pointer-events-auto flex items-start justify-between gap-3 rounded-2xl px-4 py-3 border border-[var(--ap-border-strong)] bg-[var(--ap-card-strong)] text-[var(--ap-text)] shadow-xl"
        >
          <div className="min-w-0">
            <ToastTitle className="text-xs font-bold leading-snug" />
            <ToastDescription className="text-[11px] text-[var(--ap-muted)] mt-0.5 break-all" />
          </div>
          <ToastClose
            aria-label="Đóng thông báo"
            className="shrink-0 p-1 rounded-full text-[var(--ap-muted)] hover:text-[var(--ap-text)] hover:bg-[var(--ap-card)] cursor-pointer transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </ToastClose>
        </Toast>
      )}
    </ToastRegion>
  );
}
