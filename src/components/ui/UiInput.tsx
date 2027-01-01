import { Input, InputClear, InputGroup } from '@ui-sdk/react/input';
import { X } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';

export interface UiInputProps
  extends Omit<ComponentProps<typeof Input>, 'className' | 'size' | 'render'> {
  size?: 'sm' | 'md' | 'lg';
  start?: ReactNode;
  end?: ReactNode;
  clearable?: boolean;
  clearLabel?: string;
  className?: string;
  inputClassName?: string;
}

const heights = {
  sm: 'h-8 text-xs',
  md: 'h-10 text-sm sm:text-xs',
  lg: 'h-11 text-sm',
};

export function UiInput({
  size = 'md',
  start,
  end,
  clearable = true,
  clearLabel = 'Xóa nội dung',
  className = '',
  inputClassName = '',
  ...rest
}: UiInputProps) {
  return (
    <InputGroup
      className={`relative flex items-center gap-2 rounded-xl px-3 transition-colors border border-[var(--ap-border)] bg-[var(--ap-card)] focus-within:border-[#0071E3] dark:focus-within:border-[#2997FF] focus-within:bg-[var(--ap-card-strong)] ${heights[size]} ${className}`}
    >
      {start ? (
        <span className="shrink-0 text-[var(--ap-muted)] [&_svg]:size-4">{start}</span>
      ) : null}
      <Input
        className={`w-full h-full bg-transparent outline-none text-[var(--ap-text)] placeholder:text-[var(--ap-muted)] ${inputClassName}`}
        {...rest}
      />
      {clearable ? (
        <InputClear
          aria-label={clearLabel}
          className="shrink-0 p-1 rounded-full text-[var(--ap-muted)] hover:text-[var(--ap-text)] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer transition-colors"
        >
          <X className="w-3.5 h-3.5" />
        </InputClear>
      ) : null}
      {end ? <span className="shrink-0 text-[var(--ap-muted)]">{end}</span> : null}
    </InputGroup>
  );
}
