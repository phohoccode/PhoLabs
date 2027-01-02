import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Download, Star } from 'lucide-react';
import { AppIconSvg } from '@/components/AppIconSvg';
import {
  categoryLabel,
  formatBytes,
  isLiveDownloadable,
  platformLabel,
  projectStatusMeta,
} from '@/lib/format';
import type { CategoryItem, PlatformItem, Project } from '@/lib/types';

interface FeaturedHeroBannerProps {
  projects: Project[];
  platforms: PlatformItem[];
  categories: CategoryItem[];
}

const AUTO_ADVANCE_MS = 6000;

export function FeaturedHeroBanner({
  projects,
  platforms,
  categories,
}: FeaturedHeroBannerProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<'next' | 'prev'>('next');
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const count = projects.length;
  const safeIndex = count > 0 ? activeIndex % count : 0;

  const goToIndex = useCallback(
    (nextIdx: number) => {
      if (count <= 1 || nextIdx === safeIndex) return;
      setDirection(nextIdx > safeIndex ? 'next' : 'prev');
      setActiveIndex(nextIdx);
    },
    [count, safeIndex]
  );

  const goNext = useCallback(() => {
    if (count <= 1) return;
    setDirection('next');
    setActiveIndex((prev) => (prev + 1) % count);
  }, [count]);

  const goPrev = useCallback(() => {
    if (count <= 1) return;
    setDirection('prev');
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }, [count]);

  useEffect(() => {
    if (count <= 1 || isPaused) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      if (!document.hidden) {
        setDirection('next');
        setActiveIndex((prev) => (prev + 1) % count);
      }
    }, AUTO_ADVANCE_MS);

    return () => window.clearInterval(timer);
  }, [count, isPaused]);

  if (count === 0) return null;

  const project = projects[safeIndex];
  const liveRel = isLiveDownloadable(project.latest_release) ? project.latest_release! : null;
  const st = projectStatusMeta(liveRel && project.status === 'plan' ? 'live' : project.status);
  const platName = platformLabel(project.platform, platforms);
  const catName = categoryLabel(project.category_slug || 'utilities', categories);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
    touchStartY.current = e.touches[0]?.clientY ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null || count <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const endY = e.changedTouches[0]?.clientY ?? touchStartY.current;
    const dx = endX - touchStartX.current;
    const dy = endY - touchStartY.current;
    touchStartX.current = null;
    touchStartY.current = null;

    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  const contentAnimClass = direction === 'prev' ? 'animate-hero-prev' : 'animate-hero-next';

  return (
    <section
      aria-label="Ứng dụng nổi bật"
      aria-roledescription="carousel"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative -mx-4 -mt-5 sm:mx-0 sm:mt-0"
    >
      {/* CINEMATIC DARK BLENDED HERO CARD (#181A1F — full-bleed on Mobile, rounded card on sm+) */}
      <div className="relative overflow-hidden rounded-none sm:rounded-2xl bg-[#181A1F] text-white border-0 sm:border sm:border-white/10 shadow-none sm:shadow-[var(--ap-shadow)]">
        {/* MOBILE: SMOOTH CROSS-FADE 16:9 COVER STAGE AT TOP */}
        <a
          href={`/projects/${project.slug}`}
          aria-label={`Xem chi tiết ${project.name}`}
          className="relative block aspect-video w-full overflow-hidden sm:hidden"
        >
          {projects.map((item, idx) => {
            const bgImg = item.cover_url || item.screenshot_urls?.[0] || '';
            const active = idx === safeIndex;
            return (
              <div
                key={`mobile-bg-${item.id}`}
                aria-hidden={!active}
                className={`absolute inset-0 transition-all duration-700 ease-out ${
                  active ? 'opacity-100 scale-100' : 'opacity-0 scale-105 pointer-events-none'
                }`}
              >
                {bgImg ? (
                  <img src={bgImg} alt={item.name} className="h-full w-full object-cover" />
                ) : (
                  <div
                    className="h-full w-full"
                    style={{
                      background:
                        item.accent_gradient ||
                        'linear-gradient(135deg, #061A3A 0%, #0A4D9C 52%, #0071E3 100%)',
                    }}
                  />
                )}
              </div>
            );
          })}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(24,26,31,0.18) 0%, rgba(24,26,31,0) 42%, rgba(24,26,31,0.68) 78%, #181A1F 100%)',
            }}
          />
        </a>

        {/* DESKTOP / TABLET: SMOOTH CROSS-FADE + SUBTLE ZOOM RIGHT BACKGROUND ARTWORK */}
        <div className="pointer-events-none hidden sm:block absolute inset-0 overflow-hidden">
          {projects.map((item, idx) => {
            const bgImg = item.cover_url || item.screenshot_urls?.[0] || '';
            const active = idx === safeIndex;
            return (
              <div
                key={`desktop-bg-${item.id}`}
                aria-hidden={!active}
                className={`absolute right-0 top-0 h-full w-full lg:w-[66%] transition-all duration-700 ease-out ${
                  active
                    ? 'opacity-55 lg:opacity-85 scale-100'
                    : 'opacity-0 scale-105'
                }`}
              >
                {bgImg ? (
                  <img
                    src={bgImg}
                    alt=""
                    className="h-full w-full object-cover object-right"
                  />
                ) : (
                  <div
                    className="h-full w-full"
                    style={{
                      background:
                        item.accent_gradient ||
                        'linear-gradient(135deg, #061A3A 0%, #0A4D9C 52%, #0071E3 100%)',
                    }}
                  />
                )}
              </div>
            );
          })}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, #181A1F 0%, #181A1F 34%, rgba(24,26,31,0.84) 52%, rgba(24,26,31,0.28) 78%, rgba(24,26,31,0.18) 100%)',
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(24,26,31,0.2) 0%, rgba(24,26,31,0) 42%, rgba(24,26,31,0.62) 100%)',
            }}
          />
        </div>

        {/* Clickable right-side hotspot on desktop */}
        <a
          href={`/projects/${project.slug}`}
          aria-label={`Mở trang ứng dụng ${project.name}`}
          tabIndex={-1}
          className="hidden lg:block absolute inset-y-0 right-0 w-[46%] z-10"
        />

        {/* MOBILE COMPACT 1-ROW FOOTER (< sm): keeps focus on 16:9 artwork with zero clutter */}
        <div
          key={`mobile-content-${project.id}`}
          className={`${contentAnimClass} sm:hidden relative z-10 px-4 pt-1 ${
            count > 1 ? 'pb-9' : 'pb-4'
          }`}
        >
          <div className="flex items-center justify-between gap-3 min-w-0">
            <a
              href={`/projects/${project.slug}`}
              className="flex items-center gap-2.5 min-w-0 flex-1"
            >
              <AppIconSvg
                name={project.name}
                slug={project.slug}
                iconUrl={project.icon_url}
                accentGradient={project.accent_gradient}
                size="sm"
              />
              <div className="min-w-0 flex-1">
                <h2 className="text-[15px] font-bold tight leading-tight text-white truncate">
                  {project.name}
                </h2>
                <div className="flex items-center gap-1.5 text-xs text-white/65 mt-0.5 tabular whitespace-nowrap overflow-hidden">
                  <span className="shrink-0">{platName}</span>
                  <span>•</span>
                  <span className="truncate">{catName}</span>
                  {(project.review_count ?? 0) > 0 ? (
                    <>
                      <span>•</span>
                      <span className="inline-flex items-center gap-0.5 font-semibold text-white shrink-0">
                        {(project.avg_rating ?? 0).toFixed(1).replace('.', ',')}
                        <Star className="w-3 h-3 fill-current text-[#60A5FA]" />
                      </span>
                    </>
                  ) : null}
                </div>
              </div>
            </a>

            {liveRel ? (
              <a
                href={`/api/download/${liveRel.id}`}
                rel="nofollow"
                className="font-display h-8.5 px-4 rounded-full inline-flex items-center justify-center text-xs font-semibold text-white bg-[#0071E3] hover:bg-[#0066CC] active:scale-[0.97] transition-all shrink-0"
              >
                Tải về
              </a>
            ) : (
              <a
                href={`/projects/${project.slug}`}
                className="font-display h-8.5 px-4 rounded-full inline-flex items-center justify-center text-xs font-semibold text-white bg-white/14 hover:bg-white/22 border border-white/15 active:scale-[0.97] transition-all shrink-0"
              >
                Xem
              </a>
            )}
          </div>
        </div>

        {/* DESKTOP / TABLET FOREGROUND CONTENT (fixed height across all slides for zero layout jump) */}
        <div
          key={`content-${project.id}`}
          className={`${contentAnimClass} hidden sm:flex sm:flex-col sm:justify-center relative z-10 max-w-xl sm:h-[340px] lg:h-[400px] sm:px-8 lg:px-11 gap-4 lg:gap-5 ${
            count > 1 ? 'sm:pb-8 lg:pb-10' : ''
          }`}
        >
          {/* Icon + Title + Metadata */}
          <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
            <a href={`/projects/${project.slug}`} className="shrink-0">
              <AppIconSvg
                name={project.name}
                slug={project.slug}
                iconUrl={project.icon_url}
                accentGradient={project.accent_gradient}
                size="md"
              />
            </a>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 min-w-0">
                <h2 className="text-2xl sm:text-3xl lg:text-[34px] font-bold tight leading-tight text-white truncate">
                  <a
                    href={`/projects/${project.slug}`}
                    className="hover:text-[#60A5FA] transition-colors"
                  >
                    {project.name}
                  </a>
                </h2>
                <span
                  className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0"
                  style={{
                    background: st.bg,
                    color: st.color === 'var(--ap-green)' ? '#4ADE80' : '#FACC15',
                  }}
                >
                  {st.label}
                </span>
              </div>

              <div className="flex items-center gap-1.5 text-xs sm:text-[13px] text-white/70 mt-1 tabular whitespace-nowrap overflow-hidden">
                <span className="font-medium text-white/90 shrink-0">{platName}</span>
                <span>•</span>
                <span className="truncate">{catName}</span>
                {(project.review_count ?? 0) > 0 ? (
                  <>
                    <span>•</span>
                    <span className="inline-flex items-center gap-0.5 font-semibold text-white shrink-0">
                      {(project.avg_rating ?? 0).toFixed(1).replace('.', ',')}
                      <Star className="w-3 h-3 fill-current text-[#60A5FA]" />
                    </span>
                  </>
                ) : null}
                {liveRel && liveRel.file_size_bytes > 0 ? (
                  <>
                    <span>•</span>
                    <span className="shrink-0">{formatBytes(liveRel.file_size_bytes)}</span>
                  </>
                ) : null}
              </div>
            </div>
          </div>

          {/* Description: strictly clamped to 3 lines with fixed 3-line height */}
          <p className="text-sm leading-[1.625] h-[4.875rem] text-white/75 line-clamp-3 [overflow-wrap:anywhere]">
            {project.tagline}
          </p>

          {/* CTA Buttons */}
          <div className="flex items-center gap-2.5">
            {liveRel ? (
              <a
                href={`/api/download/${liveRel.id}`}
                rel="nofollow"
                className="font-display h-10 sm:h-11 px-5 sm:px-6 rounded-xl inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#0071E3] hover:bg-[#0066CC] active:scale-[0.98] transition-all shadow-lg"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>Tải miễn phí v{liveRel.version}</span>
              </a>
            ) : null}

            <a
              href={`/projects/${project.slug}`}
              className={`font-display h-10 sm:h-11 px-4 sm:px-5 rounded-xl inline-flex items-center justify-center gap-2 text-sm font-semibold active:scale-[0.98] transition-all ${
                liveRel
                  ? 'text-white bg-white/10 hover:bg-white/18 border border-white/15'
                  : 'text-white bg-[#0071E3] hover:bg-[#0066CC] shadow-lg'
              }`}
            >
              <span>Xem chi tiết</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </a>
          </div>
        </div>

        {/* APPLE-STYLE FROSTED-GLASS DOT CAPSULE AT BOTTOM CENTER */}
        {count > 1 ? (
          <div
            role="tablist"
            aria-label="Chọn ứng dụng nổi bật"
            className="absolute bottom-2.5 sm:bottom-3 left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/10"
          >
            {projects.map((item, idx) => {
              const active = idx === safeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Xem ${item.name}`}
                  title={item.name}
                  onClick={() => goToIndex(idx)}
                  className={`h-1.5 rounded-full cursor-pointer transition-all duration-300 ease-out ${
                    active
                      ? 'w-5 bg-white shadow-xs'
                      : 'w-1.5 bg-white/40 hover:bg-white/75'
                  }`}
                />
              );
            })}
          </div>
        ) : null}
      </div>
    </section>
  );
}
