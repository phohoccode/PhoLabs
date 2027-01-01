import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import type { Project } from '@/lib/types';
import { AppPreview16x9 } from '@/components/AppPreview16x9';

interface ScreenshotGalleryProps {
  project: Project;
}

export function ScreenshotGallery({ project }: ScreenshotGalleryProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const images =
    project.screenshot_urls && project.screenshot_urls.length > 0
      ? project.screenshot_urls
      : project.cover_url
        ? [project.cover_url]
        : [];

  const updateScrollButtons = () => {
    const el = scrollerRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  useEffect(() => {
    updateScrollButtons();
    const raf = requestAnimationFrame(updateScrollButtons);
    window.addEventListener('resize', updateScrollButtons);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateScrollButtons);
      if (scrollerRef.current) ro.observe(scrollerRef.current);
      if (trackRef.current) ro.observe(trackRef.current);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', updateScrollButtons);
      ro?.disconnect();
    };
  }, [images.length]);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowRight') setLightboxIdx((i) => (i === null ? null : (i + 1) % images.length));
      if (e.key === 'ArrowLeft')
        setLightboxIdx((i) => (i === null ? null : (i - 1 + images.length) % images.length));
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [lightboxIdx, images.length]);

  const scrollByDir = (dir: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(320, el.clientWidth * 0.75), behavior: 'smooth' });
  };

  // Fallback when no real screenshots/cover uploaded yet: show clean interactive AppPreview16x9
  if (images.length === 0) {
    return (
      <section aria-label="Ảnh giao diện ứng dụng">
        <div className="flat-media-frame rounded-2xl max-w-2xl">
          <AppPreview16x9 project={project} showBadge={false} />
        </div>
      </section>
    );
  }

  const lightboxModal =
    lightboxIdx !== null && images[lightboxIdx] && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Xem ảnh phóng to"
            className="animate-dialog-backdrop fixed inset-0 z-[120] bg-black/90 backdrop-blur-md flex flex-col justify-between p-4 sm:p-6"
            onClick={() => setLightboxIdx(null)}
          >
            {/* Top bar */}
            <div
              className="shrink-0 flex items-center justify-between gap-4 text-white/90"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="text-sm font-semibold truncate">{project.name}</span>
                <span className="text-xs font-semibold tabular px-2.5 py-0.5 rounded-full bg-white/12 text-white/80">
                  {lightboxIdx + 1} / {images.length}
                </span>
              </div>
              <button
                type="button"
                aria-label="Đóng xem ảnh"
                onClick={() => setLightboxIdx(null)}
                className="w-10 h-10 rounded-full bg-white/12 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Center Image Stage */}
            <div className="relative flex-1 min-h-0 w-full flex items-center justify-center my-3 sm:my-4">
              {images.length > 1 ? (
                <>
                  <button
                    type="button"
                    aria-label="Ảnh trước"
                    onClick={(e) => {
                      e.stopPropagation();
                      setLightboxIdx((lightboxIdx - 1 + images.length) % images.length);
                    }}
                    className="absolute left-0 sm:left-2 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-white/14 hover:bg-white/28 text-white flex items-center justify-center cursor-pointer transition-colors backdrop-blur-sm"
                  >
                    <ChevronLeft className="w-6 h-6" />
                  </button>
                  <button
                    type="button"
                    aria-label="Ảnh tiếp theo"
                    onClick={(e) => {
                      e.stopPropagation();
                      setLightboxIdx((lightboxIdx + 1) % images.length);
                    }}
                    className="absolute right-0 sm:right-2 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-white/14 hover:bg-white/28 text-white flex items-center justify-center cursor-pointer transition-colors backdrop-blur-sm"
                  >
                    <ChevronRight className="w-6 h-6" />
                  </button>
                </>
              ) : null}

              <div
                className="w-full h-full flex items-center justify-center px-12 sm:px-16"
                onClick={(e) => e.stopPropagation()}
              >
                <img
                  key={images[lightboxIdx]}
                  src={images[lightboxIdx]}
                  alt={`${project.name} — Ảnh ${lightboxIdx + 1}`}
                  className="max-h-full max-w-full w-auto h-auto rounded-2xl object-contain shadow-2xl animate-banner-swap"
                />
              </div>
            </div>

            {/* Bottom Thumbnail Strip (when multiple images) */}
            {images.length > 1 ? (
              <div
                className="shrink-0 flex items-center justify-center gap-2 overflow-x-auto no-scrollbar py-1"
                onClick={(e) => e.stopPropagation()}
              >
                {images.map((thumbUrl, i) => {
                  const active = i === lightboxIdx;
                  return (
                    <button
                      key={`thumb-${thumbUrl}-${i}`}
                      type="button"
                      onClick={() => setLightboxIdx(i)}
                      aria-label={`Xem ảnh ${i + 1}`}
                      className={`shrink-0 h-11 sm:h-12 rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                        active
                          ? 'border-[#2997FF] opacity-100 scale-105'
                          : 'border-white/15 opacity-55 hover:opacity-90'
                      }`}
                    >
                      <img
                        src={thumbUrl}
                        alt=""
                        className="h-full w-auto max-w-[80px] object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="shrink-0 h-2" />
            )}
          </div>,
          document.body
        )
      : null;

  return (
    <section aria-label="Ảnh giao diện ứng dụng" className="relative">
      <div className="relative group/gallery">
        <div
          ref={scrollerRef}
          onScroll={updateScrollButtons}
          className="overflow-x-auto no-scrollbar scroll-smooth pb-1"
        >
          <div ref={trackRef} className="flex items-stretch gap-3.5 w-max">
            {images.map((url, idx) => (
              <button
                key={`${url}-${idx}`}
                type="button"
                onClick={() => setLightboxIdx(idx)}
                className="group relative shrink-0 h-[200px] sm:h-[250px] rounded-2xl overflow-hidden border border-[var(--ap-border)] bg-[var(--ap-card)] cursor-zoom-in transition-all duration-200 hover:border-[var(--ap-border-strong)] focus-visible:outline-2 focus-visible:outline-[var(--ap-blue)]"
              >
                <img
                  src={url}
                  alt={`${project.name} — Ảnh ${idx + 1}`}
                  loading={idx === 0 ? 'eager' : 'lazy'}
                  onLoad={updateScrollButtons}
                  className="h-full w-auto max-w-[82vw] sm:max-w-[440px] object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <span className="absolute bottom-2.5 right-2.5 w-7 h-7 rounded-full bg-black/55 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm">
                  <Expand className="w-3.5 h-3.5" />
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Play Store style floating left/right arrows */}
        {canScrollLeft ? (
          <button
            type="button"
            aria-label="Cuộn ảnh sang trái"
            onClick={() => scrollByDir(-1)}
            className="flex absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 sm:w-10 sm:h-10 rounded-full items-center justify-center bg-[var(--ap-card-strong)]/95 backdrop-blur-sm border border-[var(--ap-border-strong)] text-[var(--ap-text)] shadow-lg hover:scale-105 active:scale-95 transition-all cursor-pointer z-10"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        ) : null}

        {canScrollRight ? (
          <button
            type="button"
            aria-label="Cuộn ảnh sang phải"
            onClick={() => scrollByDir(1)}
            className="flex absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 sm:w-10 sm:h-10 rounded-full items-center justify-center bg-[var(--ap-card-strong)]/95 backdrop-blur-sm border border-[var(--ap-border-strong)] text-[var(--ap-text)] shadow-lg hover:scale-105 active:scale-95 transition-all cursor-pointer z-10"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        ) : null}
      </div>

      {lightboxModal}
    </section>
  );
}
