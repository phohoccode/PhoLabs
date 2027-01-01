import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { useToast } from '@/context/ToastContext';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface PwaInstallButtonProps {
  label?: string;
  className?: string;
}

export function PwaInstallButton({
  label = 'Cài ứng dụng',
  className = '',
}: PwaInstallButtonProps) {
  const { showToast } = useToast();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setInstalled(true);
      return;
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (installed || !deferredPrompt) return null;

  const handleInstall = async () => {
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setInstalled(true);
        showToast('Đang cài đặt ứng dụng', 'Bạn có thể mở nhanh từ màn hình chính.');
      }
      setDeferredPrompt(null);
    } catch {
      // ignore
    }
  };

  return (
    <button
      type="button"
      onClick={handleInstall}
      className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[13px] font-semibold cursor-pointer text-[var(--ap-blue)] bg-[var(--ap-blue-soft)] hover:opacity-90 transition-opacity ${className}`}
    >
      <span className="truncate">{label}</span>
      <Download className="w-3.5 h-3.5 shrink-0" />
    </button>
  );
}
