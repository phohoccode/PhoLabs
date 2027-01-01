import { SegmentedControl, SegmentedControlItem } from '@ui-sdk/react/segmented-control';
import type { ReactNode } from 'react';

export interface UiTabOption<T extends string> {
  value: T;
  label: ReactNode;
  icon?: ReactNode;
}

export interface UiTabsProps<T extends string> {
  options: readonly UiTabOption<T>[];
  value: T;
  onValueChange: (value: T) => void;
  'aria-label': string;
  size?: 'sm' | 'md';
  className?: string;
}

export function UiTabs<T extends string>({
  options,
  value,
  onValueChange,
  size = 'md',
  className = '',
  ...aria
}: UiTabsProps<T>) {
  const itemPad = size === 'sm' ? 'h-8 px-3.5 text-[13px]' : 'h-9 px-4 text-sm';

  return (
    <SegmentedControl<T>
      aria-label={aria['aria-label']}
      value={value}
      onValueChange={(next) => {
        if (next !== null) onValueChange(next);
      }}
      className={`inline-flex items-center gap-0.5 p-1 rounded-full border border-[var(--ap-border)] bg-[var(--ap-card)] overflow-x-auto no-scrollbar ${className}`}
    >
      {options.map((opt) => (
        <SegmentedControlItem
          key={opt.value}
          value={opt.value}
          className={`inline-flex items-center justify-center gap-1.5 rounded-full font-semibold whitespace-nowrap cursor-pointer select-none transition-all duration-150 outline-none text-[var(--ap-muted)] hover:text-[var(--ap-text)] data-[checked]:bg-[var(--ap-card-strong)] data-[checked]:text-[var(--ap-text)] data-[checked]:shadow-xs focus-visible:ring-2 focus-visible:ring-[#0071E3] [&_svg]:size-3.5 ${itemPad}`}
        >
          {opt.icon}
          <span>{opt.label}</span>
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
}
