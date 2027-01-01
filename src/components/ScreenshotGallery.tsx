import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import type { Project } from '@/lib/types';
import { AppPreview16x9 } from '@/components/AppPreview16x9';

interface ScreenshotGalleryProps {
  project: Project;
}

export function ScreenshotGallery({ project }: ScreenshotGalleryProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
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
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  };

  useEffect(() => {
    updateScrollButtons();
    window.addEventListener('resize', updateScrollButtons);
    return () => window.removeEventListener('resize', updateScrollButtons);
  }, [images.length]);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowRight') setLightboxIdx((i) => (i === null ? null : (i + 1) % images.length));
      if (e.key === 'ArrowLeft')
        setLightboxIdx((i) => (i === null ? null : (i - 1 + images.length) % images.length));
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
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

  return (
    <section aria-label="Ảnh giao diện ứng dụng" className="relative">
      <div className="relative group/gallery">
        <div
          ref={scrollerRef}
          onScroll={updateScrollButtons}
          className="flex items-stretch gap-3.5 overflow-x-auto no-scrollbar scroll-smooth pb-1"
        >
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
                className="h-full w-auto max-w-[82vw] sm:max-w-[440px] object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
              <span className="absolute bottom-2.5 right-2.5 w-7 h-7 rounded-full bg-black/55 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm">
                <Expand className="w-3.5 h-3.5" />
              </span>
            </button>
          ))}
        </div>

        {/* Play Store style floating left/right arrows */}
        {canScrollLeft ? (
          <button
            type="button"
            aria-label="Cuộn ảnh sang trái"
            onClick={() => scrollByDir(-1)}
            className="hidden sm:flex absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full items-center justify-center bg-[var(--ap-card-strong)] border border-[var(--ap-border-strong)] text-[var(--ap-text)] shadow-lg hover:scale-105 active:scale-95 transition-all cursor-pointer z-10"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        ) : null}

        {canScrollRight ? (
          <button
            type="button"
            aria-label="Cuộn ảnh sang phải"
            onClick={() => scrollByDir(1)}
            className="hidden sm:flex absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full items-center justify-center bg-[var(--ap-card-strong)] border border-[var(--ap-border-strong)] text-[var(--ap-text)] shadow-lg hover:scale-105 active:scale-95 transition-all cursor-pointer z-10"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        ) : null}
      </div>

      {/* Lightbox Modal */}
      {lightboxIdx !== null && images[lightboxIdx] ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Xem ảnh phóng to"
          className="animate-dialog-backdrop fixed inset-0 z-[70] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
          onClick={() => setLightboxIdx(null)}
        >
          <button
            type="button"
            aria-label="Đóng xem ảnh"
            onClick={() => setLightboxIdx(null)}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/12 hover:bg-white/22 text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          {images.length > 1 ? (
            <>
              <button
                type="button"
                aria-label="Ảnh trước"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((lightboxIdx - 1 + images.length) % images.length);
                }}
                className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/12 hover:bg-white/22 text-white flex items-center justify-center cursor-pointer transition-colors"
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
                className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/12 hover:bg-white/22 text-white flex items-center justify-center cursor-pointer transition-colors"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          ) : null}

          <div
            className="relative max-w-5xl max-h-[86vh] flex flex-col items-center gap-3 animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              key={images[lightboxIdx]}
              src={images[lightboxIdx]}
              alt={`${project.name} — Ảnh ${lightboxIdx + 1}`}
              className="max-h-[78vh] max-w-full rounded-2xl object-contain shadow-2xl animate-banner-swap"
            />
            <div className="text-xs font-semibold tabular text-white/80">
              {lightboxIdx + 1} / {images.length}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
