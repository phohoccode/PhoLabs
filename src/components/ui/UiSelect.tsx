import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectLabel,
  SelectList,
  SelectTrigger,
  SelectValue,
} from '@ui-sdk/react/select';
import { Check, ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';

export interface UiSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface UiSelectProps {
  label?: ReactNode;
  options: readonly UiSelectOption[];
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export function UiSelect({
  label,
  options,
  value,
  defaultValue,
  onValueChange,
  placeholder = 'Chọn…',
  disabled,
  className = '',
}: UiSelectProps) {
  const controlled = value !== undefined ? { value } : {};
  const initial = defaultValue !== undefined ? { defaultValue } : {};

  return (
    <Select<string>
      {...controlled}
      {...initial}
      onValueChange={(next) => onValueChange?.(next)}
      disabled={disabled}
    >
      <div className={`flex flex-col gap-1.5 ${className}`}>
        {label ? (
          <SelectLabel className="text-[13px] font-medium text-[var(--ap-muted)]">
            {label}
          </SelectLabel>
        ) : null}
        <SelectTrigger className="h-10 w-full px-3 rounded-xl flex items-center justify-between gap-2 text-sm font-medium cursor-pointer border border-[var(--ap-border)] bg-[var(--ap-card)] text-[var(--ap-text)] hover:border-[var(--ap-border-strong)] focus-visible:outline-2 focus-visible:outline-[#0071E3] disabled:opacity-50">
          <SelectValue placeholder={placeholder} className="truncate" />
          <ChevronDown className="w-4 h-4 shrink-0 text-[var(--ap-muted)]" />
        </SelectTrigger>
      </div>

      <SelectContent
        sideOffset={6}
        className="animate-popover z-50 min-w-[var(--ui-trigger-width,180px)] rounded-2xl p-1.5 border border-[var(--ap-border-strong)] bg-[var(--ap-card-strong)] text-[var(--ap-text)] shadow-xl outline-none"
      >
        <SelectList className="max-h-64 overflow-y-auto space-y-0.5 outline-none">
          {options.map((opt) => (
            <SelectItem
              key={opt.value}
              value={opt.value}
              label={opt.label}
              disabled={opt.disabled}
              className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-medium cursor-pointer select-none outline-none data-[highlighted]:bg-[var(--ap-card)] data-[selected]:font-semibold data-[disabled]:opacity-40"
            >
              <span className="truncate">{opt.label}</span>
              <SelectItemIndicator className="text-[var(--ap-blue)] shrink-0">
                <Check className="w-3.5 h-3.5" />
              </SelectItemIndicator>
            </SelectItem>
          ))}
        </SelectList>
      </SelectContent>
    </Select>
  );
}
