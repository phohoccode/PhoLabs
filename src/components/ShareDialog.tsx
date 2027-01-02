import { useEffect, useState } from 'react';
import { Check, Copy, Mail, Share2 } from 'lucide-react';
import { UiDialog } from '@/components/ui/UiDialog';
import { Input } from '@ui-sdk/react/input';
import { UiButton } from '@/components/ui/UiButton';
import { AppIconSvg } from '@/components/AppIconSvg';
import { useToast } from '@/context/ToastContext';
import type { Project } from '@/lib/types';

interface ShareDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: Project;
  shareUrl: string;
  siteName: string;
}

interface ShareChannel {
  id: string;
  label: string;
  accent: string;
  href: string;
  icon: React.ReactNode;
}

export function ShareDialog({
  open,
  onOpenChange,
  project,
  shareUrl,
  siteName,
}: ShareDialogProps) {
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);

  useEffect(() => {
    setCanNativeShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function');
  }, []);

  useEffect(() => {
    if (!open) setCopied(false);
  }, [open]);

  const encodedUrl = encodeURIComponent(shareUrl);
  const shareTitle = `${project.name} — ${siteName}`;
  const shareText = `${project.name}: ${project.tagline}`;
  const encodedText = encodeURIComponent(shareText);
  const encodedTitle = encodeURIComponent(shareTitle);

  const channels: ShareChannel[] = [
    {
      id: 'facebook',
      label: 'Facebook',
      accent: '#1877F2',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      icon: (
        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
          <path d="M13.5 21v-7.5h2.55l.4-3H13.5V8.6c0-.87.24-1.46 1.5-1.46h1.6V4.45c-.28-.04-1.23-.12-2.34-.12-2.31 0-3.9 1.41-3.9 4v2.17H7.75v3h2.61V21h3.14z" />
        </svg>
      ),
    },
    {
      id: 'x',
      label: 'X',
      accent: '#111827',
      href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedText}`,
      icon: (
        <svg viewBox="0 0 24 24" className="w-4.5 h-4.5 fill-current" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      ),
    },
    {
      id: 'telegram',
      label: 'Telegram',
      accent: '#26A5E4',
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
      icon: (
        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
          <path d="M20.665 3.717l-17.73 6.837c-1.21.486-1.203 1.161-.222 1.462l4.552 1.42 10.532-6.645c.498-.303.953-.14.579.192l-8.533 7.701-.314 4.692c.46 0 .663-.211.921-.46l2.211-2.15 4.599 3.397c.848.467 1.457.227 1.668-.785l3.019-14.228c.309-1.239-.473-1.8-1.282-1.434z" />
        </svg>
      ),
    },
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      accent: '#25D366',
      href: `https://api.whatsapp.com/send?text=${encodeURIComponent(`${shareText}\n${shareUrl}`)}`,
      icon: (
        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
          <path d="M12.031 2C6.504 2 2 6.504 2 12.031c0 1.766.461 3.49 1.337 5.012L2 22l5.095-1.336a9.992 9.992 0 0 0 4.936 1.304h.004c5.524 0 10.025-4.504 10.025-10.031C22.06 6.504 17.556 2 12.031 2zm5.85 14.165c-.246.693-1.433 1.325-1.976 1.404-.502.075-1.153.106-1.863-.118-.432-.137-.986-.32-1.695-.626-2.982-1.287-4.929-4.303-5.077-4.502-.148-.198-1.212-1.613-1.212-3.077s.766-2.183 1.038-2.48c.272-.297.593-.372.791-.372.198 0 .396.002.569.01.183.009.428-.069.67.513.247.594.841 2.054.915 2.203.074.148.124.322.025.52-.099.198-.149.322-.297.495-.148.173-.312.387-.445.52-.148.148-.303.309-.13.606.173.297.768 1.268 1.65 2.054 1.133 1.01 2.089 1.323 2.386 1.471.297.148.47.124.643-.074.173-.198.742-.866.94-1.163.198-.297.396-.248.668-.148.272.099 1.732.817 2.029.965.297.148.495.223.569.347.074.124.074.717-.173 1.41z" />
        </svg>
      ),
    },
    {
      id: 'threads',
      label: 'Threads',
      accent: '#111827',
      href: `https://www.threads.net/intent/post?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`,
      icon: (
        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
          <path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32l-1.757-1.18c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221z" />
        </svg>
      ),
    },
    {
      id: 'linkedin',
      label: 'LinkedIn',
      accent: '#0A66C2',
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      icon: (
        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
          <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
        </svg>
      ),
    },
    {
      id: 'reddit',
      label: 'Reddit',
      accent: '#FF4500',
      href: `https://www.reddit.com/submit?url=${encodedUrl}&title=${encodedTitle}`,
      icon: (
        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5.8 11.33c.02.16.03.33.03.5 0 2.55-2.97 4.62-6.63 4.62s-6.63-2.07-6.63-4.62c0-.17.01-.34.03-.5a1.5 1.5 0 0 1-.6-1.2 1.5 1.5 0 0 1 2.56-1.06 7.45 7.45 0 0 1 4.13-1.3l.78-3.68a.4.4 0 0 1 .48-.31l2.63.56a1.08 1.08 0 1 1-.14.74l-2.3-.49-.68 3.24a7.4 7.4 0 0 1 4.08 1.3 1.5 1.5 0 0 1 2.56 1.06c0 .49-.24.92-.6 1.19zM9.25 13a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3zm5.5 0a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3zm-5.22 3.43a.38.38 0 0 0 0 .54c.67.67 1.72 1 2.47 1s1.8-.33 2.47-1a.38.38 0 1 0-.54-.54c-.52.52-1.37.78-1.93.78s-1.41-.26-1.93-.78a.38.38 0 0 0-.54 0z" />
        </svg>
      ),
    },
    {
      id: 'email',
      label: 'Email',
      accent: '#0071E3',
      href: `mailto:?subject=${encodedTitle}&body=${encodeURIComponent(`${shareText}\n\n${shareUrl}`)}`,
      icon: <Mail className="w-5 h-5" />,
    },
  ];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      showToast('Đã sao chép liên kết', shareUrl);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      showToast('Không thể sao chép tự động, vui lòng sao chép thủ công.');
    }
  };

  const handleNativeShare = async () => {
    if (!navigator.share) return;
    try {
      await navigator.share({
        title: shareTitle,
        text: shareText,
        url: shareUrl,
      });
    } catch {
      // User dismissed native share sheet
    }
  };

  return (
    <UiDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Chia sẻ ứng dụng"
      description="Chọn nền tảng muốn chia sẻ hoặc sao chép liên kết trực tiếp."
      maxWidthClass="max-w-md"
    >
      <div className="space-y-5">
        {/* Mini App Header */}
        <div className="flex items-center gap-3 p-3 rounded-xl border border-[var(--ap-border)] bg-[var(--ap-bg-alt)]">
          <AppIconSvg
            name={project.name}
            slug={project.slug}
            iconUrl={project.icon_url}
            accentGradient={project.accent_gradient}
            size="sm"
          />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold text-[var(--ap-text)] truncate">{project.name}</div>
            <div className="text-xs text-[var(--ap-muted)] line-clamp-1 [overflow-wrap:anywhere]">
              {project.tagline}
            </div>
          </div>
        </div>

        {/* Native Web Share API Button (Zalo, Messenger, AirDrop, SMS...) */}
        {canNativeShare ? (
          <UiButton
            type="button"
            variant="soft"
            size="md"
            icon={<Share2 />}
            onClick={handleNativeShare}
            className="w-full max-w-full overflow-hidden"
          >
            <span className="truncate">Chia sẻ qua Zalo, Messenger…</span>
          </UiButton>
        ) : null}

        {/* Social & Messaging Platform Grid */}
        <div className="grid grid-cols-4 gap-2">
          {channels.map((ch) => (
            <a
              key={ch.id}
              href={ch.href}
              target={ch.id === 'email' ? undefined : '_blank'}
              rel={ch.id === 'email' ? undefined : 'noopener noreferrer'}
              className="group flex flex-col items-center justify-center gap-1.5 py-2.5 px-1 rounded-xl border border-[var(--ap-border)] bg-[var(--ap-card)] hover:border-[var(--ap-border-strong)] hover:bg-[var(--ap-bg-alt)] transition-all text-center min-w-0"
            >
              <span
                className="w-10 h-10 rounded-full flex items-center justify-center text-white shadow-xs transition-transform group-hover:scale-105"
                style={{ backgroundColor: ch.accent }}
              >
                {ch.icon}
              </span>
              <span className="text-[11px] sm:text-xs font-semibold text-[var(--ap-text)] truncate max-w-full">
                {ch.label}
              </span>
            </a>
          ))}
        </div>

        {/* Direct Link Copy Box */}
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-[var(--ap-muted)]">Liên kết trực tiếp</div>
          <div className="flex items-center gap-2 p-1.5 pl-3 rounded-xl border border-[var(--ap-border)] bg-[var(--ap-card)]">
            <Input
              type="text"
              readOnly
              value={shareUrl}
              aria-label="Liên kết trang ứng dụng"
              onFocus={(e) => e.currentTarget.select()}
              className="flex-1 min-w-0 bg-transparent text-xs font-mono text-[var(--ap-text)] outline-none truncate"
            />
            <UiButton
              type="button"
              variant={copied ? 'soft' : 'primary'}
              size="sm"
              icon={copied ? <Check /> : <Copy />}
              onClick={handleCopy}
            >
              {copied ? 'Đã sao chép' : 'Sao chép'}
            </UiButton>
          </div>
        </div>
      </div>
    </UiDialog>
  );
}
