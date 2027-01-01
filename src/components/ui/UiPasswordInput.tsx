import {
  PasswordInput,
  PasswordInputControl,
  PasswordInputToggle,
} from '@ui-sdk/react/password-input';
import { Eye, EyeOff } from 'lucide-react';
import type { ReactNode } from 'react';

export interface UiPasswordInputProps {
  id?: string;
  name?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  autoComplete?: 'current-password' | 'new-password';
  size?: 'sm' | 'md' | 'lg';
  start?: ReactNode;
  className?: string;
}

const heights = {
  sm: 'h-9 text-[13px]',
  md: 'h-10 text-sm',
  lg: 'h-11 text-[15px]',
};

export function UiPasswordInput({
  id,
  name,
  value,
  onValueChange,
  placeholder = 'Nhập mật khẩu',
  required,
  disabled,
  autoComplete = 'current-password',
  size = 'md',
  start,
  className = '',
}: UiPasswordInputProps) {
  return (
    <PasswordInput
      name={name}
      value={value}
      onValueChange={onValueChange}
      required={required}
      disabled={disabled}
      autoComplete={autoComplete}
      className={`relative flex items-center gap-2 rounded-xl px-3 transition-colors border border-[var(--ap-border)] bg-[var(--ap-card)] focus-within:border-[#0071E3] dark:focus-within:border-[#2997FF] focus-within:bg-[var(--ap-card-strong)] ${heights[size]} ${className}`}
    >
      {start ? (
        <span className="shrink-0 text-[var(--ap-muted)] [&_svg]:size-4">{start}</span>
      ) : null}
      <PasswordInputControl
        id={id}
        placeholder={placeholder}
        className="w-full h-full bg-transparent outline-none text-[var(--ap-text)] placeholder:text-[var(--ap-muted)]"
      />
      <PasswordInputToggle
        aria-label="Hiện mật khẩu"
        className="shrink-0 p-1 rounded-full text-[var(--ap-muted)] hover:text-[var(--ap-text)] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-[var(--ap-blue)]"
      >
        {(state) =>
          state.visible ? (
            <EyeOff className="w-4 h-4" aria-hidden="true" />
          ) : (
            <Eye className="w-4 h-4" aria-hidden="true" />
          )
        }
      </PasswordInputToggle>
    </PasswordInput>
  );
}
