import type { CSSProperties } from 'react';
import { ChevronRight } from 'lucide-react';
import { getCategoryTheme, getPlatformTheme } from '@/lib/categoryThemes';
import { getTaxonomyIcon } from '@/lib/taxonomyIcons';
import type { CategoryItem, PlatformItem } from '@/lib/types';

interface CategoriesHubViewProps {
  categories: CategoryItem[];
  platforms: PlatformItem[];
  projectCountByCategory: Record<string, number>;
  projectCountByPlatform: Record<string, number>;
  onSelectCategory: (slug: string) => void;
  onSelectPlatform: (slug: string) => void;
}

export function CategoriesHubView({
  categories,
  platforms,
  projectCountByCategory,
  projectCountByPlatform,
  onSelectCategory,
  onSelectPlatform,
}: CategoriesHubViewProps) {
  return (
    <section aria-label="Danh mục ứng dụng" className="animate-banner-swap space-y-8 min-w-0">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tight text-[var(--ap-text)]">Danh mục</h1>
      </div>

      {/* SECTION 1: APP CATEGORIES (Apple App Store Colorful Gradient Cards) */}
      {categories.length > 0 ? (
        <div className="space-y-3.5">
          <div className="flex items-center gap-1 text-base sm:text-lg font-bold tight text-[var(--ap-text)]">
            <h2>Ứng dụng theo thể loại</h2>
            <ChevronRight className="w-4 h-4 text-[var(--ap-muted)]" />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {categories.map((cat, idx) => {
              const Icon = getTaxonomyIcon(cat.icon);
              const theme = getCategoryTheme(cat.slug);
              const count = projectCountByCategory[cat.slug] ?? 0;

              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => onSelectCategory(cat.slug)}
                  style={
                    {
                      background: theme.gradient,
                      '--stagger-i': idx,
                    } as CSSProperties
                  }
                  className="animate-stagger group relative aspect-[16/10] w-full rounded-2xl overflow-hidden text-left p-3.5 sm:p-4 flex flex-col justify-between cursor-pointer shadow-sm hover:shadow-lg hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0071E3]"
                >
                  {/* Soft ambient highlight orb */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-8 -right-8 w-28 h-28 rounded-full blur-2xl opacity-75 transition-transform duration-300 group-hover:scale-125"
                    style={{ background: theme.glow }}
                  />

                  {/* Subtle giant decorative icon watermark */}
                  <Icon
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-2 -top-2 w-20 h-20 sm:w-24 sm:h-24 text-white/15 -rotate-12 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6"
                  />

                  {/* Elevated frosted 3D-like icon badge */}
                  <div className="relative z-10 flex items-start justify-between gap-2">
                    <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/20 backdrop-blur-md border border-white/25 flex items-center justify-center text-white shadow-sm transition-transform duration-200 group-hover:scale-105">
                      <Icon className="w-5 h-5" />
                    </span>
                    {count > 0 ? (
                      <span className="text-[11px] font-semibold tabular px-2 py-0.5 rounded-full bg-black/18 backdrop-blur-sm text-white/95">
                        {count}
                      </span>
                    ) : null}
                  </div>

                  {/* Category label at bottom-left */}
                  <div className="relative z-10 min-w-0">
                    <div className="text-[14px] sm:text-[15px] font-bold leading-snug text-white drop-shadow-xs line-clamp-2 [overflow-wrap:anywhere]">
                      {cat.name}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* SECTION 2: DEVICES & PLATFORMS (Apple App Store Second Section Style) */}
      {platforms.length > 0 ? (
        <div className="space-y-3.5">
          <div className="flex items-center gap-1 text-base sm:text-lg font-bold tight text-[var(--ap-text)]">
            <h2>Thiết bị &amp; Nền tảng</h2>
            <ChevronRight className="w-4 h-4 text-[var(--ap-muted)]" />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {platforms.map((plat, idx) => {
              const Icon = getTaxonomyIcon(plat.icon);
              const theme = getPlatformTheme(plat.slug);
              const count = projectCountByPlatform[plat.slug] ?? 0;

              return (
                <button
                  key={plat.slug}
                  type="button"
                  onClick={() => onSelectPlatform(plat.slug)}
                  style={
                    {
                      background: theme.gradient,
                      '--stagger-i': idx,
                    } as CSSProperties
                  }
                  className="animate-stagger group relative aspect-[16/10] w-full rounded-2xl overflow-hidden text-left p-3.5 sm:p-4 flex flex-col justify-between cursor-pointer shadow-sm hover:shadow-lg hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0071E3]"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-8 -right-8 w-28 h-28 rounded-full blur-2xl opacity-75 transition-transform duration-300 group-hover:scale-125"
                    style={{ background: theme.glow }}
                  />

                  <Icon
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-2 -top-2 w-20 h-20 sm:w-24 sm:h-24 text-white/15 -rotate-12 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6"
                  />

                  <div className="relative z-10 flex items-start justify-between gap-2">
                    <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/20 backdrop-blur-md border border-white/25 flex items-center justify-center text-white shadow-sm transition-transform duration-200 group-hover:scale-105">
                      <Icon className="w-5 h-5" />
                    </span>
                    {count > 0 ? (
                      <span className="text-[11px] font-semibold tabular px-2 py-0.5 rounded-full bg-black/18 backdrop-blur-sm text-white/95">
                        {count}
                      </span>
                    ) : null}
                  </div>

                  <div className="relative z-10 min-w-0">
                    <div className="text-[14px] sm:text-[15px] font-bold leading-snug text-white drop-shadow-xs truncate">
                      {plat.name}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </section>
  );
}
