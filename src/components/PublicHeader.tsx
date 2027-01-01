import { Box, Github, Moon, Sun } from 'lucide-react';
import { Button } from '@ui-sdk/react/button';
import { Toolbar, ToolbarLink, ToolbarSeparator } from '@ui-sdk/react/toolbar';
import { useTheme } from '@/context/ThemeContext';

interface PublicHeaderProps {
  siteName: string;
  githubUrl?: string;
  isHome?: boolean;
}

export function PublicHeader({
  siteName,
  githubUrl,
  isHome = false,
}: PublicHeaderProps) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <header
      className="sticky top-0 z-40 border-b"
      style={{
        background: 'var(--ui-surface)',
        borderColor: 'var(--ui-border)',
      }}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        <a
          href="/"
          className="inline-flex items-center gap-2.5 font-semibold tracking-tight"
          style={{ color: 'var(--ui-foreground)' }}
        >
          <span
            className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
            style={{
              background: 'var(--ui-primary)',
              color: 'var(--ui-primary-foreground)',
            }}
          >
            <Box className="w-4 h-4" strokeWidth={2.2} aria-hidden="true" />
          </span>
          <span className="text-sm font-bold tight">{siteName}</span>
        </a>

        <Toolbar data-nav="" aria-label="Điều hướng chính" className="hidden sm:inline-flex">
          <ToolbarLink href={isHome ? '#apps' : '/#apps'}>Ứng dụng</ToolbarLink>
          <ToolbarLink href={isHome ? '#releases' : '/#releases'}>Cập nhật</ToolbarLink>
          {githubUrl ? (
            <>
              <ToolbarSeparator />
              <ToolbarLink href={githubUrl} target="_blank" rel="noreferrer">
                <Github className="w-3.5 h-3.5" aria-hidden="true" />
                <span>GitHub</span>
              </ToolbarLink>
            </>
          ) : null}
        </Toolbar>

        <Button
          aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
          title={isDark ? 'Chuyển sang sáng' : 'Chuyển sang tối'}
          onClick={toggleTheme}
          className="w-8 px-0"
        >
          <Sun className="hidden dark:block" strokeWidth={2} aria-hidden="true" />
          <Moon className="block dark:hidden" strokeWidth={2} aria-hidden="true" />
        </Button>
      </div>
    </header>
  );
}
