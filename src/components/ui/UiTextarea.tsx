import { Textarea } from '@ui-sdk/react/textarea';
import type { ComponentProps } from 'react';

export interface UiTextareaProps
  extends Omit<ComponentProps<typeof Textarea>, 'className' | 'render'> {
  className?: string;
}

export function UiTextarea({
  className = '',
  autoResize = false,
  ...rest
}: UiTextareaProps) {
  return (
    <Textarea
      autoResize={autoResize}
      className={`w-full px-3 py-2.5 rounded-xl text-sm outline-none border border-[var(--ap-border)] bg-[var(--ap-card)] text-[var(--ap-text)] placeholder:text-[var(--ap-muted)] focus:border-[#0071E3] dark:focus:border-[#2997FF] focus:bg-[var(--ap-card-strong)] transition-colors ${className}`}
      {...rest}
    />
  );
}
