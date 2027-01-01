import { Button } from '@ui-sdk/react/button';
import type { ComponentProps, ReactNode } from 'react';

export type UiButtonVariant = 'primary' | 'soft' | 'outline' | 'ghost' | 'danger';
export type UiButtonSize = 'sm' | 'md' | 'lg';

export interface UiButtonProps
  extends Omit<ComponentProps<typeof Button>, 'className' | 'render'> {
  variant?: UiButtonVariant;
  size?: UiButtonSize;
  href?: string;
  target?: string;
  rel?: string;
  icon?: ReactNode;
  iconPosition?: 'start' | 'end';
  className?: string;
  children?: ReactNode;
}

const sizeClasses: Record<UiButtonSize, string> = {
  sm: 'h-8.5 px-3.5 text-[13px] gap-1.5 [&_svg]:size-3.5',
  md: 'h-10 px-4 text-sm gap-2 [&_svg]:size-4',
  lg: 'h-11 px-5 text-[15px] gap-2 [&_svg]:size-4',
};

const variantClasses: Record<UiButtonVariant, string> = {
  primary:
    'bg-[#0071E3] text-white hover:bg-[#0066CC] dark:bg-[#2997FF] dark:text-[#04111F] dark:hover:bg-[#47A6FF] shadow-xs',
  soft:
    'bg-[var(--ap-blue-soft)] text-[var(--ap-blue)] hover:opacity-85',
  outline:
    'bg-[var(--ap-card-strong)] text-[var(--ap-text)] border border-[var(--ap-border)] hover:border-[var(--ap-border-strong)] hover:bg-[var(--ap-card)]',
  ghost:
    'bg-transparent text-[var(--ap-text)] hover:bg-[var(--ap-card)]',
  danger:
    'bg-[var(--ap-red-bg)] text-[var(--ap-red)] hover:opacity-85',
};

export function UiButton({
  variant = 'outline',
  size = 'md',
  href,
  target,
  rel,
  icon,
  iconPosition = 'start',
  className = '',
  children,
  ...rest
}: UiButtonProps) {
  const classes = `font-display inline-flex items-center justify-center rounded-full font-semibold whitespace-nowrap cursor-pointer select-none transition-all duration-150 active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0071E3] [&_svg]:shrink-0 ${sizeClasses[size]} ${variantClasses[variant]} ${className}`;

  const content = (
    <>
      {icon && iconPosition === 'start' ? icon : null}
      {children}
      {icon && iconPosition === 'end' ? icon : null}
    </>
  );

  if (href) {
    return (
      <Button
        render={<a href={href} target={target} rel={rel} />}
        className={classes}
        {...rest}
      >
        {content}
      </Button>
    );
  }

  return (
    <Button className={classes} {...rest}>
      {content}
    </Button>
  );
}
