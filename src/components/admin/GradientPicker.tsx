import { useMemo, useState } from 'react';
import { Check, Code2 } from 'lucide-react';
import { UiInput } from '@/components/ui/UiInput';

interface GradientPreset {
  name: string;
  value: string;
}

const PRESETS: GradientPreset[] = [
  { name: 'Xanh PhoLabs', value: 'linear-gradient(135deg, #061A3A 0%, #0A4D9C 52%, #0071E3 100%)' },
  { name: 'Xanh đại dương', value: 'linear-gradient(135deg, #0055D4 0%, #0071E3 50%, #38BDF8 100%)' },
  { name: 'Hoàng hôn tím cam', value: 'linear-gradient(135deg, #1E1B4B 0%, #BE185D 55%, #F97316 100%)' },
  { name: 'Ngọc lục bảo', value: 'linear-gradient(135deg, #062C2B 0%, #0F766E 55%, #16A34A 100%)' },
  { name: 'Tím chàm', value: 'linear-gradient(135deg, #1E1B4B 0%, #4F46E5 55%, #A855F7 100%)' },
  { name: 'Hồng san hô', value: 'linear-gradient(135deg, #881337 0%, #E11D48 55%, #FB7185 100%)' },
  { name: 'Hổ phách ấm', value: 'linear-gradient(135deg, #78350F 0%, #D97706 55%, #FBBF24 100%)' },
  { name: 'Bạc hà tươi', value: 'linear-gradient(135deg, #0E7490 0%, #06B6D4 55%, #34D399 100%)' },
  { name: 'Đêm xanh thẫm', value: 'linear-gradient(135deg, #0F172A 0%, #1E3A8A 55%, #2563EB 100%)' },
  { name: 'Than chì tối giản', value: 'linear-gradient(135deg, #0F172A 0%, #334155 100%)' },
];

interface ParsedGradient {
  angle: number;
  start: string;
  end: string;
}

function parseSimpleGradient(css: string): ParsedGradient {
  const angleMatch = css.match(/(\d{1,3})deg/i);
  const hexes = css.match(/#[0-9a-fA-F]{6}/g);
  return {
    angle: angleMatch ? Math.min(360, Math.max(0, Number(angleMatch[1]))) : 135,
    start: hexes && hexes[0] ? hexes[0] : '#0055D4',
    end: hexes && hexes.length >= 2 ? hexes[hexes.length - 1] : '#38BDF8',
  };
}

interface GradientPickerProps {
  value: string;
  onChange: (next: string) => void;
}

export function GradientPicker({ value, onChange }: GradientPickerProps) {
  const [showCss, setShowCss] = useState(false);

  const parsed = useMemo(() => parseSimpleGradient(value), [value]);
  const previewBg = value.trim() || PRESETS[0].value;

  const updateCustom = (nextAngle: number, nextStart: string, nextEnd: string) => {
    onChange(`linear-gradient(${nextAngle}deg, ${nextStart} 0%, ${nextEnd} 100%)`);
  };

  return (
    <div className="rounded-xl p-3.5 border border-[var(--ap-border)] bg-[var(--ap-card)] space-y-3">
      {/* Header + Live Preview Swatch */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-8 h-8 rounded-lg border border-black/10 dark:border-white/15 shrink-0 shadow-xs"
            style={{ background: previewBg }}
          />
          <div className="min-w-0">
            <div className="text-sm font-semibold text-[var(--ap-text)]">Màu nền chuyển sắc</div>
            <div className="text-xs text-[var(--ap-muted)] truncate">
              Áp dụng cho ảnh nền đầu trang, khung xem trước và biểu tượng khi chưa tải ảnh.
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowCss((v) => !v)}
          className={`h-7 px-2.5 rounded-full inline-flex items-center gap-1 text-xs font-semibold cursor-pointer border transition-colors shrink-0 ${
            showCss
              ? 'border-transparent bg-[var(--ap-blue-soft)] text-[var(--ap-blue)]'
              : 'border-[var(--ap-border)] bg-[var(--ap-card-strong)] text-[var(--ap-muted)] hover:text-[var(--ap-text)]'
          }`}
        >
          <Code2 className="w-3.5 h-3.5" />
          <span>Mã màu</span>
        </button>
      </div>

      {/* Curated 1-Click Swatch Grid */}
      <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
        {PRESETS.map((preset) => {
          const active = value.trim().toLowerCase() === preset.value.toLowerCase();
          return (
            <button
              key={preset.name}
              type="button"
              title={preset.name}
              aria-label={preset.name}
              onClick={() => onChange(preset.value)}
              className={`relative h-8 rounded-lg cursor-pointer transition-transform hover:scale-105 active:scale-95 flex items-center justify-center ${
                active
                  ? 'ring-2 ring-offset-2 ring-[var(--ap-blue)] ring-offset-[var(--ap-card)]'
                  : 'ring-1 ring-black/10 dark:ring-white/15'
              }`}
              style={{ background: preset.value }}
            >
              {active ? <Check className="w-3.5 h-3.5 text-white drop-shadow" strokeWidth={3} /> : null}
            </button>
          );
        })}
      </div>

      {/* Custom 2-Color Picker + Angle Slider */}
      <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[var(--ap-border)]">
        <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--ap-muted)] cursor-pointer">
          <span>Màu 1</span>
          <input
            type="color"
            value={parsed.start}
            onChange={(e) => updateCustom(parsed.angle, e.target.value, parsed.end)}
            className="w-7 h-7 rounded-md border border-[var(--ap-border)] bg-transparent cursor-pointer p-0.5"
          />
        </label>

        <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--ap-muted)] cursor-pointer">
          <span>Màu 2</span>
          <input
            type="color"
            value={parsed.end}
            onChange={(e) => updateCustom(parsed.angle, parsed.start, e.target.value)}
            className="w-7 h-7 rounded-md border border-[var(--ap-border)] bg-transparent cursor-pointer p-0.5"
          />
        </label>

        <div className="flex items-center gap-2 flex-1 min-w-[140px]">
          <span className="text-xs font-medium text-[var(--ap-muted)] shrink-0">
            Góc <span className="tabular font-semibold text-[var(--ap-text)]">{parsed.angle}°</span>
          </span>
          <input
            type="range"
            min={0}
            max={360}
            step={5}
            value={parsed.angle}
            onChange={(e) => updateCustom(Number(e.target.value), parsed.start, parsed.end)}
            className="w-full accent-[#0071E3] cursor-pointer"
          />
        </div>
      </div>

      {/* Optional Raw CSS Input */}
      {showCss ? (
        <div className="pt-1">
          <UiInput
            value={value}
            onValueChange={onChange}
            placeholder="linear-gradient(135deg, #0055D4 0%, #38BDF8 100%)"
            inputClassName="font-mono text-xs"
            size="sm"
          />
        </div>
      ) : null}
    </div>
  );
}
