import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
} from '@ui-sdk/react/slider';

export interface UiSliderProps {
  value: number;
  onValueChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  'aria-label': string;
  className?: string;
}

export function UiSlider({
  value,
  onValueChange,
  min = 0,
  max = 100,
  step = 1,
  disabled,
  className = '',
  ...aria
}: UiSliderProps) {
  return (
    <Slider<number>
      value={value}
      onValueChange={(next) => {
        if (typeof next === 'number') onValueChange(next);
      }}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      className={`w-full ${className}`}
    >
      <SliderControl className="relative flex h-6 w-full touch-none select-none items-center cursor-pointer data-[disabled]:opacity-50 data-[disabled]:cursor-not-allowed">
        <SliderTrack className="relative h-1.5 w-full rounded-full bg-black/10 dark:bg-white/15">
          <SliderIndicator className="absolute top-0 bottom-0 rounded-full bg-[var(--ap-blue)]" />
          <SliderThumb
            aria-label={aria['aria-label']}
            className="absolute top-1/2 block h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white border-2 border-[var(--ap-blue)] shadow-sm transition-transform hover:scale-110 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--ap-blue)]"
          />
        </SliderTrack>
      </SliderControl>
    </Slider>
  );
}
