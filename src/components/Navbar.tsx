import { Box, Home, Moon, Shield, Sun } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTheme } from '@/context/ThemeContext';

interface NavbarProps {
  siteName: string;
}

export function Navbar({ siteName }: NavbarProps) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-40 glass-bar border-b border-[var(--ap-border)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-13 flex items-center justify-between gap-3">
        <a href="/" className="font-display flex items-center gap-2 text-[15px] font-bold tracking-tight text-[var(--ap-text)]">
          <span
            className="w-6 h-6 rounded-lg flex items-center justify-center text-white shrink-0"
            style={{ background: 'var(--ap-blue)' }}
          >
            <Box className="w-3.5 h-3.5" strokeWidth={2.3} />
          </span>
          <span>{siteName}</span>
        </a>

        <div className="flex items-center gap-2">
          <div className="flex items-center p-0.5 rounded-full border border-[var(--ap-border)] bg-[var(--ap-card)] text-[13px] font-semibold">
            <a
              href="/"
              className="px-3 py-1 rounded-full inline-flex items-center gap-1.5 text-[var(--ap-muted)] hover:text-[var(--ap-text)] transition-colors"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Trang chủ</span>
            </a>
            <Link
              to="/admin/projects"
              className="px-3 py-1 rounded-full inline-flex items-center gap-1.5 bg-[var(--ap-card-strong)] text-[var(--ap-text)] shadow-xs"
            >
              <Shield className="w-3.5 h-3.5 text-[var(--ap-blue)]" />
              <span>Quản trị</span>
            </Link>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
            className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer border border-[var(--ap-border)] bg-[var(--ap-card)] text-[var(--ap-text)] hover:border-[var(--ap-border-strong)] transition-colors"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
