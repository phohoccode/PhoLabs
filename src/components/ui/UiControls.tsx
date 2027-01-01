import { Switch, SwitchThumb } from '@ui-sdk/react/switch';
import { Checkbox, CheckboxIndicator } from '@ui-sdk/react/checkbox';
import { Check } from 'lucide-react';
import { useId } from 'react';

interface UiSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
}

export function UiSwitch({ checked, onChange, label, disabled }: UiSwitchProps) {
  const id = useId();
  return (
    <div className="inline-flex items-center gap-2.5">
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onChange}
        disabled={disabled}
        className="relative inline-flex h-6 w-10 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors bg-black/15 dark:bg-white/20 data-[checked]:bg-[#0071E3] dark:data-[checked]:bg-[#2997FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0071E3] disabled:opacity-50"
      >
        <SwitchThumb className="block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-150 translate-x-0 data-[checked]:translate-x-4" />
      </Switch>
      <label htmlFor={id} className="text-xs font-medium cursor-pointer select-none text-[var(--ap-text)]">
        {label}
      </label>
    </div>
  );
}

interface UiCheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
}

export function UiCheckbox({ checked, onChange, label, disabled }: UiCheckboxProps) {
  const id = useId();
  return (
    <div className="inline-flex items-start gap-2.5">
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={(v) => onChange(v === true)}
        disabled={disabled}
        className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-md border border-[var(--ap-border-strong)] bg-[var(--ap-card)] text-white cursor-pointer transition-colors data-[checked]:border-[#0071E3] data-[checked]:bg-[#0071E3] dark:data-[checked]:border-[#2997FF] dark:data-[checked]:bg-[#2997FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0071E3] disabled:opacity-50"
      >
        <CheckboxIndicator>
          <Check className="w-3 h-3" strokeWidth={3} />
        </CheckboxIndicator>
      </Checkbox>
      <label htmlFor={id} className="text-xs leading-relaxed cursor-pointer select-none text-[var(--ap-text)]">
        {label}
      </label>
    </div>
  );
}
