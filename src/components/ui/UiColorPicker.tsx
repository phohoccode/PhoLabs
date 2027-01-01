import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerAreaThumb,
  ColorPickerEyeDropper,
  ColorPickerInput,
  ColorPickerSlider,
  ColorPickerSliderThumb,
  ColorPickerSwatch,
} from '@ui-sdk/react/color-picker';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@ui-sdk/react/popover';
import { Pipette } from 'lucide-react';

export interface UiColorPickerProps {
  value: string;
  onValueChange: (value: string) => void;
  label: string;
  className?: string;
}

export function UiColorPicker({
  value,
  onValueChange,
  label,
  className = '',
}: UiColorPickerProps) {
  return (
    <Popover>
      <PopoverTrigger
        aria-label={`Chọn ${label}`}
        className={`inline-flex items-center gap-2 h-8 px-2.5 rounded-lg text-xs font-medium cursor-pointer border border-[var(--ap-border)] bg-[var(--ap-card-strong)] text-[var(--ap-text)] hover:border-[var(--ap-border-strong)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ap-blue)] ${className}`}
      >
        <span
          className="w-4.5 h-4.5 rounded-md border border-black/15 dark:border-white/20 shrink-0 shadow-xs"
          style={{ backgroundColor: value }}
          aria-hidden="true"
        />
        <span className="text-[var(--ap-muted)]">{label}</span>
        <span className="font-mono text-[11px] uppercase tabular text-[var(--ap-text)]">
          {value}
        </span>
      </PopoverTrigger>

      <PopoverContent
        sideOffset={8}
        align="start"
        aria-label={`Bảng chọn ${label}`}
        className="animate-popover z-50 w-60 rounded-2xl p-3 border border-[var(--ap-border-strong)] bg-[var(--ap-card-strong)] text-[var(--ap-text)] shadow-2xl outline-none"
      >
        <ColorPicker
          aria-label={label}
          space="hsv"
          value={value}
          onValueChange={onValueChange}
          className="flex flex-col gap-3"
        >
          <ColorPickerArea
            className="relative h-36 w-full rounded-xl cursor-crosshair touch-none shadow-[inset_0_0_0_1px_var(--ap-border)]"
            style={{ background: 'var(--color-area-background)' }}
          >
            <ColorPickerAreaThumb
              className="w-4 h-4 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.35)] -translate-x-1/2 -translate-y-1/2 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ap-blue)]"
              style={{ background: 'var(--color-picker-color)' }}
            />
          </ColorPickerArea>

          <ColorPickerSlider
            channel="hue"
            className="relative h-3 w-full rounded-full touch-none shadow-[inset_0_0_0_1px_var(--ap-border)] cursor-pointer"
            style={{ background: 'var(--color-slider-background)' }}
          >
            <ColorPickerSliderThumb
              className="w-4 h-4 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.35)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ap-blue)]"
              style={{
                top: '50%',
                background: 'var(--color-picker-color)',
                translate: 'calc(var(--color-slider-thumb-position) * -1) -50%',
              }}
            />
          </ColorPickerSlider>

          <div className="flex items-center gap-2">
            <ColorPickerSwatch
              className="w-8 h-8 rounded-lg border border-black/15 dark:border-white/20 shrink-0"
              style={{ background: 'var(--color-picker-color)' }}
            />
            <ColorPickerInput
              aria-label={`Mã màu ${label}`}
              className="flex-1 min-w-0 h-8 px-2.5 rounded-lg font-mono text-xs uppercase outline-none border border-[var(--ap-border)] bg-[var(--ap-card)] text-[var(--ap-text)] focus:border-[var(--ap-blue)]"
            />
            <ColorPickerEyeDropper
              aria-label="Hút màu từ màn hình"
              className="w-8 h-8 rounded-lg inline-flex items-center justify-center shrink-0 cursor-pointer border border-[var(--ap-border)] bg-[var(--ap-card)] text-[var(--ap-muted)] hover:text-[var(--ap-text)] hover:border-[var(--ap-border-strong)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <Pipette className="w-3.5 h-3.5" aria-hidden="true" />
            </ColorPickerEyeDropper>
          </div>
        </ColorPicker>
      </PopoverContent>
    </Popover>
  );
}
