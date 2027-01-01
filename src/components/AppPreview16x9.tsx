import { Check, Layers, ShieldCheck, X } from 'lucide-react';
import type { Project } from '@/lib/types';
import { platformLabel, projectStatusMeta } from '@/lib/format';

interface AppPreview16x9Props {
  project: Project;
  className?: string;
  showBadge?: boolean;
}

/**
 * 16:9 CH Play Web style preview thumbnail.
 * Displays the uploaded cover image when available, or renders a bespoke crisp product mockup
 * tailored to each flagship app (or an adaptive gradient card for newly added apps).
 */
export function AppPreview16x9({
  project,
  className = '',
  showBadge = true,
}: AppPreview16x9Props) {
  const st = projectStatusMeta(project.status);

  return (
    <div
      className={`relative w-full aspect-[16/9] overflow-hidden select-none ${className}`}
      style={{ background: 'var(--ap-card)' }}
    >
      {project.cover_url ? (
        <img
          src={project.cover_url}
          alt={project.name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          loading="lazy"
        />
      ) : project.slug === 'iclipvault' ? (
        <div
          className="w-full h-full p-4 flex items-center justify-center relative overflow-hidden transition-transform duration-300 group-hover:scale-[1.02]"
          style={{
            background: 'linear-gradient(135deg, #061A3A 0%, #0A4D9C 55%, #0071E3 100%)',
          }}
        >
          <div className="w-full max-w-[260px] rounded-2xl bg-[#11141C]/90 border border-white/15 p-3 shadow-2xl space-y-2 text-white">
            <div className="flex items-center justify-between text-[10px] text-white/70 pb-1.5 border-b border-white/10">
              <span className="font-semibold text-white">Lịch sử Clipboard</span>
              <span className="tabular text-[#60B2FF]">100% Local</span>
            </div>
            <div className="rounded-xl bg-white/10 px-2.5 py-2 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[9px] font-semibold text-[#60B2FF]">Đã ghim • Tài khoản</div>
                <div className="text-[11px] font-mono tabular truncate">0011 0042 9876 5432</div>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[9px] font-semibold bg-[#0071E3] text-white shrink-0">
                Dán
              </span>
            </div>
            <div className="rounded-xl bg-white/5 px-2.5 py-1.5 flex items-center justify-between gap-2">
              <span className="text-[10px] text-white/80 truncate">Keyboard Extension • Back Tap</span>
              <span className="text-[9px] text-white/55 tabular shrink-0">2m</span>
            </div>
          </div>
        </div>
      ) : project.slug === 'iswipeclean' ? (
        <div
          className="w-full h-full p-4 flex items-center justify-center relative overflow-hidden transition-transform duration-300 group-hover:scale-[1.02]"
          style={{
            background: 'linear-gradient(135deg, #1E1B4B 0%, #831843 52%, #EA580C 100%)',
          }}
        >
          <div className="relative w-44 h-28 flex items-center justify-center">
            <div className="absolute inset-x-3 -top-1 bottom-2 rounded-2xl bg-white/15 -rotate-6" />
            <div className="absolute inset-x-2 top-0 bottom-1 rounded-2xl bg-white/20 rotate-3" />
            <div
              className="relative w-full h-full rounded-2xl p-3 text-white flex flex-col justify-between shadow-2xl border border-white/20"
              style={{ background: 'linear-gradient(145deg, #312E81, #BE185D 62%, #F97316)' }}
            >
              <div className="flex items-center justify-between text-[10px] font-semibold">
                <span className="px-2 py-0.5 rounded-full bg-black/35">Video 4K</span>
                <span className="px-2 py-0.5 rounded-full bg-black/35 tabular">284 MB</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold">Quẹt để dọn</span>
                <div className="flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-black/35 text-[#FF6961] flex items-center justify-center">
                    <X className="w-3 h-3" strokeWidth={2.6} />
                  </span>
                  <span className="w-5 h-5 rounded-full bg-black/35 text-[#32D74B] flex items-center justify-center">
                    <Check className="w-3 h-3" strokeWidth={2.6} />
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : project.slug === 'idocshield' ? (
        <div
          className="w-full h-full p-4 flex items-center justify-center relative overflow-hidden transition-transform duration-300 group-hover:scale-[1.02]"
          style={{
            background: 'linear-gradient(135deg, #062C2B 0%, #0F5132 55%, #16A34A 100%)',
          }}
        >
          <div className="relative w-56 h-28 rounded-2xl bg-white/95 text-[#0F172A] p-3 flex flex-col justify-between shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between text-[10px] font-bold">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#137333]" />
                <span>Giấy tờ bảo vệ</span>
              </span>
              <span className="text-[#137333]">EXIF Off</span>
            </div>
            <div className="space-y-1.5 opacity-45">
              <div className="h-1.5 w-24 rounded bg-slate-600" />
              <div className="h-1.5 w-36 rounded bg-slate-500" />
              <div className="h-1.5 w-20 rounded bg-slate-500" />
            </div>
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center -rotate-12">
              <span className="text-[10px] font-black tracking-[0.16em] px-2 py-0.5 rounded border border-red-600/50 text-red-600/60 whitespace-nowrap">
                WATERMARK AN TOÀN
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div
          className="w-full h-full p-4 text-white flex flex-col justify-between transition-transform duration-300 group-hover:scale-[1.02]"
          style={{
            background:
              project.accent_gradient || 'linear-gradient(135deg, #1E293B 0%, #0071E3 100%)',
          }}
        >
          <div className="flex items-center justify-between">
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-black/30">
              {platformLabel(project.platform)}
            </span>
            <Layers className="w-4 h-4 opacity-80" />
          </div>
          <div>
            <div className="text-base font-bold tight">{project.name}</div>
            <div className="text-[11px] opacity-80 line-clamp-1 mt-0.5">{project.tagline}</div>
          </div>
        </div>
      )}

      {showBadge ? (
        <span
          className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold backdrop-blur-md shadow-xs"
          style={{
            background: 'rgba(15, 20, 30, 0.72)',
            color: st.color === 'var(--ap-green)' ? '#4ADE80' : '#FACC15',
            border: '1px solid rgba(255,255,255,0.14)',
          }}
        >
          {st.label}
        </span>
      ) : null}
    </div>
  );
}
