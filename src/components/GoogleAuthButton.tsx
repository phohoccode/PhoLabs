import { useEffect, useRef, useState } from 'react';
import { LogOut } from 'lucide-react';
import { useUserAuth } from '@/context/UserAuthContext';

export function GoogleGIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.45c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.58-5.17 3.58-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

interface GoogleAuthButtonProps {
  compact?: boolean;
  label?: string;
}

export function GoogleAuthButton({ compact = false, label = 'Đăng nhập' }: GoogleAuthButtonProps) {
  const { user, loading, loginWithGoogle, logout } = useUserAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [imgError, setImgError] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setImgError(false);
  }, [user?.avatar_url]);

  useEffect(() => {
    if (!menuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  if (loading) {
    return (
      <div className="h-9 w-9 rounded-full bg-[var(--ap-card)] border border-[var(--ap-border)] animate-pulse shrink-0" />
    );
  }

  if (!user) {
    return (
      <button
        type="button"
        onClick={() => loginWithGoogle()}
        className={`font-display inline-flex items-center justify-center gap-2 rounded-full font-semibold cursor-pointer border border-[var(--ap-border)] bg-[var(--ap-card-strong)] text-[var(--ap-text)] hover:border-[var(--ap-border-strong)] hover:bg-[var(--ap-card)] active:scale-[0.98] transition-all shrink-0 ${
          compact ? 'h-8 px-2.5 text-xs' : 'h-9 px-3.5 text-[13px]'
        }`}
      >
        <GoogleGIcon className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
        <span>{label}</span>
      </button>
    );
  }

  const initials = (user.name || 'U').trim().slice(0, 1).toUpperCase();

  return (
    <div ref={boxRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setMenuOpen((o) => !o)}
        aria-label={`Tài khoản ${user.name}`}
        className={`flex items-center justify-center rounded-full border border-[var(--ap-border)] bg-[var(--ap-card-strong)] hover:border-[var(--ap-border-strong)] cursor-pointer transition-colors ${
          compact ? 'w-8 h-8 p-0.5' : 'gap-2 p-0.5 pr-2.5'
        }`}
      >
        {user.avatar_url && !imgError ? (
          <img
            src={user.avatar_url}
            alt={user.name}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-7 h-7 rounded-full object-cover shrink-0"
          />
        ) : (
          <span className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white bg-[var(--ap-blue)] shrink-0">
            {initials}
          </span>
        )}
        {!compact ? (
          <span className="text-[13px] font-semibold max-w-[112px] truncate text-[var(--ap-text)]">
            {user.name}
          </span>
        ) : null}
      </button>

      {menuOpen ? (
        <div className="animate-popover absolute right-0 mt-2 w-60 rounded-2xl p-3 border border-[var(--ap-border-strong)] bg-[var(--ap-card-strong)] text-[var(--ap-text)] shadow-xl z-50">
          <div className="flex items-center gap-2.5 pb-2.5 mb-2 border-b border-[var(--ap-border)]">
            {user.avatar_url && !imgError ? (
              <img
                src={user.avatar_url}
                alt={user.name}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-9 h-9 rounded-full object-cover shrink-0"
              />
            ) : (
              <span className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold text-white bg-[var(--ap-blue)] shrink-0">
                {initials}
              </span>
            )}
            <div className="min-w-0">
              <div className="text-sm font-bold truncate">{user.name}</div>
              {user.email ? (
                <div className="text-xs text-[var(--ap-muted)] truncate">{user.email}</div>
              ) : null}
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              setMenuOpen(false);
              await logout();
            }}
            className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-[13px] font-semibold text-[var(--ap-red)] hover:bg-[var(--ap-red-bg)] cursor-pointer transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Đăng xuất</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
