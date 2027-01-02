import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Download,
  Github,
  Monitor,
  Share2,
  Smartphone,
  Star,
} from 'lucide-react';
import { AppIconSvg } from '@/components/AppIconSvg';
import { AppPreview16x9 } from '@/components/AppPreview16x9';
import { UiButton } from '@/components/ui/UiButton';
import type { CategoryItem, PlatformItem, Project } from '@/lib/types';
import { categoryLabel, platformLabel, projectStatusMeta } from '@/lib/format';
import { renderSafeMarkdown } from '@/lib/markdown';

interface ProjectLivePreviewProps {
  project: Project;
  siteName: string;
  platforms?: PlatformItem[];
  categories?: CategoryItem[];
}

type PreviewMode = 'detail' | 'card';
type ViewportMode = 'desktop' | 'mobile';

export function ProjectLivePreview({
  project,
  siteName,
  platforms,
  categories,
}: ProjectLivePreviewProps) {
  const [mode, setMode] = useState<PreviewMode>('detail');
  const [viewport, setViewport] = useState<ViewportMode>('desktop');

  const st = projectStatusMeta(project.status);
  const isLive = project.status === 'live';
  const heroBgImage = project.cover_url || project.screenshot_urls?.[0] || '';
  const galleryImages =
    project.screenshot_urls && project.screenshot_urls.length > 0
      ? project.screenshot_urls
      : project.cover_url
        ? [project.cover_url]
        : [];
  const isMobileSim = viewport === 'mobile';

  return (
    <div className="h-full flex flex-col bg-[var(--ap-bg-alt)]">
      {/* Preview Toolbar */}
      <div className="shrink-0 px-4 py-2.5 border-b border-[var(--ap-border)] bg-[var(--ap-card-strong)] flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center p-0.5 rounded-full border border-[var(--ap-border)] bg-[var(--ap-card)] text-xs font-semibold">
          <button
            type="button"
            onClick={() => setMode('detail')}
            className={`h-7 px-3 rounded-full cursor-pointer transition-all ${
              mode === 'detail'
                ? 'bg-[var(--ap-card-strong)] text-[var(--ap-text)] shadow-xs'
                : 'text-[var(--ap-muted)] hover:text-[var(--ap-text)]'
            }`}
          >
            Trang chi tiết
          </button>
          <button
            type="button"
            onClick={() => setMode('card')}
            className={`h-7 px-3 rounded-full cursor-pointer transition-all ${
              mode === 'card'
                ? 'bg-[var(--ap-card-strong)] text-[var(--ap-text)] shadow-xs'
                : 'text-[var(--ap-muted)] hover:text-[var(--ap-text)]'
            }`}
          >
            Thẻ Trang chủ
          </button>
        </div>

        {/* Desktop / Mobile Simulator Toggle (visible on sm+) */}
        <div className="hidden sm:inline-flex items-center p-0.5 rounded-full border border-[var(--ap-border)] bg-[var(--ap-card)] text-xs font-semibold">
          <button
            type="button"
            onClick={() => setViewport('desktop')}
            className={`h-7 px-2.5 rounded-full inline-flex items-center gap-1 cursor-pointer transition-all ${
              viewport === 'desktop'
                ? 'bg-[var(--ap-card-strong)] text-[var(--ap-text)] shadow-xs'
                : 'text-[var(--ap-muted)] hover:text-[var(--ap-text)]'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>Máy tính</span>
          </button>
          <button
            type="button"
            onClick={() => setViewport('mobile')}
            className={`h-7 px-2.5 rounded-full inline-flex items-center gap-1 cursor-pointer transition-all ${
              viewport === 'mobile'
                ? 'bg-[var(--ap-card-strong)] text-[var(--ap-text)] shadow-xs'
                : 'text-[var(--ap-muted)] hover:text-[var(--ap-text)]'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Điện thoại</span>
          </button>
        </div>
      </div>

      {/* Live Preview Canvas */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5">
        <div
          className={`mx-auto transition-all duration-300 ${
            isMobileSim
              ? 'max-w-[390px] rounded-[28px] border-2 border-[var(--ap-border-strong)] shadow-xl overflow-hidden bg-[var(--ap-bg)]'
              : 'w-full'
          }`}
        >
          {mode === 'detail' ? (
            <div className="rounded-2xl overflow-hidden border border-[var(--ap-border)] bg-[var(--ap-bg)]">
              {/* CH PLAY DARK HERO PREVIEW */}
              <div className="relative overflow-hidden bg-[#181A1F] text-white border-b border-white/10">
                <div className="pointer-events-none absolute inset-0">
                  {heroBgImage ? (
                    <img
                      src={heroBgImage}
                      alt=""
                      aria-hidden="true"
                      className={`absolute right-0 top-0 h-full object-cover ${
                        isMobileSim ? 'w-full opacity-45' : 'w-[62%] opacity-75'
                      }`}
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className={`absolute right-0 top-0 h-full opacity-60 ${
                        isMobileSim ? 'w-full' : 'w-[62%]'
                      }`}
                      style={{
                        background:
                          project.accent_gradient ||
                          'linear-gradient(135deg, #061A3A 0%, #0A4D9C 52%, #0071E3 100%)',
                      }}
                    />
                  )}
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(90deg, #181A1F 0%, #181A1F 34%, rgba(24,26,31,0.82) 58%, rgba(24,26,31,0.3) 86%, rgba(24,26,31,0.45) 100%)',
                    }}
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(24,26,31,0.15) 0%, rgba(24,26,31,0) 45%, #181A1F 100%)',
                    }}
                  />
                </div>

                <div className={`relative space-y-4 ${isMobileSim ? 'p-5' : 'p-6 sm:p-7'}`}>
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
                      <h2
                        className={`font-bold tight leading-tight text-white [overflow-wrap:anywhere] ${
                          isMobileSim ? 'text-2xl' : 'text-2xl sm:text-3xl'
                        }`}
                      >
                        {project.name || 'Tên ứng dụng'}
                      </h2>
                      <span
                        className="px-2.5 py-0.5 rounded-full text-xs font-semibold"
                        style={{
                          background: st.bg,
                          color: st.color === 'var(--ap-green)' ? '#4ADE80' : '#FACC15',
                        }}
                      >
                        {st.label}
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-[#60A5FA]">{siteName}</div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <AppIconSvg
                      name={project.name || 'App'}
                      slug={project.slug || 'preview'}
                      iconUrl={project.icon_url}
                      accentGradient={project.accent_gradient}
                      size="md"
                    />
                    <div className="flex flex-wrap items-center divide-x divide-white/15 text-xs">
                      <div className="pr-3.5">
                        <div className="inline-flex items-center gap-1 font-bold text-white">
                          <span>Mới</span>
                          <Star className="w-3 h-3 fill-current text-[#60A5FA]" />
                        </div>
                        <div className="text-[11px] text-white/65">Đánh giá</div>
                      </div>
                      <div className="px-3.5">
                        <div className="font-bold text-white">{platformLabel(project.platform, platforms)}</div>
                        <div className="text-[11px] text-white/65">Nền tảng</div>
                      </div>
                      <div className="pl-3.5">
                        <div className="font-bold text-white">{project.license || 'MIT'}</div>
                        <div className="text-[11px] text-white/65">Giấy phép</div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {isLive ? (
                      <span className="font-display h-10 px-5 rounded-xl inline-flex items-center gap-2 text-xs font-semibold text-white bg-[#0071E3]">
                        <Download className="w-3.5 h-3.5" />
                        <span>Tải miễn phí</span>
                      </span>
                    ) : (
                      <span className="font-display h-10 px-4 rounded-xl inline-flex items-center text-xs font-semibold text-white/80 bg-white/10 border border-white/15">
                        {st.label}
                      </span>
                    )}
                    {project.repo_url ? (
                      <span className="font-display h-10 px-4 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-white/10 border border-white/15">
                        <Github className="w-3.5 h-3.5" />
                        <span>Mã nguồn GitHub</span>
                      </span>
                    ) : null}
                    <span className="font-display h-9 px-3 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold text-[#60A5FA]">
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Chia sẻ</span>
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm leading-relaxed text-white/75 max-w-xl [overflow-wrap:anywhere]">
                    {project.tagline || 'Mô tả ngắn về ứng dụng sẽ hiển thị tại đây…'}
                  </p>
                </div>
              </div>

              {/* DETAIL BODY PREVIEW */}
              <div
                className={`p-5 sm:p-6 grid gap-6 ${
                  isMobileSim ? 'grid-cols-1' : 'grid-cols-1 xl:grid-cols-12'
                }`}
              >
                <div className={isMobileSim ? 'space-y-6' : 'xl:col-span-8 space-y-6 min-w-0'}>
                  {/* Gallery strip */}
                  {galleryImages.length > 0 ? (
                    <div className="flex items-stretch gap-3 overflow-x-auto no-scrollbar pb-1">
                      {galleryImages.map((url, idx) => (
                        <div
                          key={`${url}-${idx}`}
                          className="shrink-0 h-[150px] sm:h-[180px] rounded-xl overflow-hidden border border-[var(--ap-border)] bg-[var(--ap-card)]"
                        >
                          <img
                            src={url}
                            alt={`Ảnh ${idx + 1}`}
                            className="h-full w-auto max-w-[300px] object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flat-media-frame rounded-xl">
                      <AppPreview16x9 project={project} />
                    </div>
                  )}

                  {/* Description Markdown */}
                  <div className="space-y-3">
                    <div className="inline-flex items-center gap-1.5">
                      <h3 className="text-lg font-bold tight">Giới thiệu về ứng dụng này</h3>
                      <ArrowRight className="w-4 h-4 text-[var(--ap-muted)]" />
                    </div>
                    {project.description_md ? (
                      <div
                        className="ap-prose text-sm"
                        dangerouslySetInnerHTML={{ __html: renderSafeMarkdown(project.description_md) }}
                      />
                    ) : (
                      <p className="text-sm text-[var(--ap-muted)] [overflow-wrap:anywhere]">
                        {project.tagline || 'Nhập nội dung mô tả bên trái để xem trước trực tiếp tại đây.'}
                      </p>
                    )}

                    {project.tags.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {project.tags.map((tag) => (
                          <span
                            key={tag}
                            className="max-w-full truncate px-3 py-0.5 rounded-full text-xs font-medium border border-[var(--ap-border)] bg-[var(--ap-bg-alt)] text-[var(--ap-text)]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </div>

                {/* Right App Info & Quick Install Preview */}
                <div className={isMobileSim ? 'space-y-4' : 'xl:col-span-4 space-y-4'}>
                  <div className="space-y-2">
                    <div className="text-sm font-bold text-[var(--ap-text)]">Thông tin ứng dụng</div>
                    <dl className="divide-y divide-[var(--ap-border)] border-y border-[var(--ap-border)] text-xs">
                      <div className="py-2 flex items-center justify-between gap-2">
                        <dt className="text-[var(--ap-muted)]">Nhà phát triển</dt>
                        <dd className="font-semibold text-[var(--ap-text)]">{siteName}</dd>
                      </div>
                      <div className="py-2 flex items-center justify-between gap-2">
                        <dt className="text-[var(--ap-muted)]">Thể loại</dt>
                        <dd className="font-semibold text-[var(--ap-blue)]">
                          {categoryLabel(project.category_slug || 'utilities', categories)}
                        </dd>
                      </div>
                      <div className="py-2 flex items-center justify-between gap-2">
                        <dt className="text-[var(--ap-muted)]">Nền tảng</dt>
                        <dd className="font-semibold text-[var(--ap-text)]">
                          {platformLabel(project.platform, platforms)}
                        </dd>
                      </div>
                      <div className="py-2 flex items-center justify-between gap-2">
                        <dt className="text-[var(--ap-muted)]">Giấy phép</dt>
                        <dd className="font-semibold text-[var(--ap-text)]">{project.license || 'MIT'}</dd>
                      </div>
                    </dl>
                  </div>

                  <div className="py-2.5 border-y border-[var(--ap-border)] flex items-center gap-2 text-xs font-semibold text-[var(--ap-text)]">
                    <BookOpen className="w-3.5 h-3.5 text-[var(--ap-blue)] shrink-0" />
                    <span>Hướng dẫn cài đặt</span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* HOME CARD + APP STORE ROW PREVIEW */
            <div className="space-y-6 p-2 sm:p-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[var(--ap-muted)] mb-3">
                  Hiển thị dạng thẻ trên Trang chủ
                </div>
                <div className={isMobileSim ? 'w-full' : 'max-w-[360px]'}>
                  <article className="flat-app-card flex flex-col">
                    <div className="border-b border-[var(--ap-border)]">
                      <AppPreview16x9 project={project} />
                    </div>
                    <div className="p-4 flex flex-col gap-2.5">
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-3 min-w-0">
                          <AppIconSvg
                            name={project.name || 'App'}
                            slug={project.slug || 'preview'}
                            iconUrl={project.icon_url}
                            accentGradient={project.accent_gradient}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="text-base font-bold tight truncate text-[var(--ap-text)]">
                              {project.name || 'Tên ứng dụng'}
                            </div>
                            <div className="flex items-center gap-1.5 text-xs text-[var(--ap-muted)] mt-0.5 tabular whitespace-nowrap overflow-hidden">
                              <span>{platformLabel(project.platform, platforms)}</span>
                              <span>•</span>
                              <span className="truncate">
                                {categoryLabel(project.category_slug || 'utilities', categories)}
                              </span>
                              <span>•</span>
                              <span style={{ color: st.color }} className="font-semibold shrink-0">
                                {st.label}
                              </span>
                            </div>
                          </div>
                        </div>
                        <UiButton variant={isLive ? 'primary' : 'soft'} size="sm" type="button">
                          {isLive ? 'Tải về' : 'Chi tiết'}
                        </UiButton>
                      </div>
                      <p className="text-sm leading-relaxed text-[var(--ap-muted)] line-clamp-2 [overflow-wrap:anywhere]">
                        {project.tagline || 'Mô tả ngắn về ứng dụng sẽ hiển thị tại đây…'}
                      </p>
                    </div>
                  </article>
                </div>
              </div>

              <div className="pt-5 border-t border-[var(--ap-border)]">
                <div className="text-xs font-bold uppercase tracking-wider text-[var(--ap-muted)] mb-3">
                  Hiển thị trong mục Tải nhiều / Đánh giá cao
                </div>
                <div className="rounded-xl bg-[var(--ap-bg)] px-4 py-3 border border-[var(--ap-border)] flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <AppIconSvg
                      name={project.name || 'App'}
                      slug={project.slug || 'preview'}
                      iconUrl={project.icon_url}
                      accentGradient={project.accent_gradient}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-[15px] font-bold tight text-[var(--ap-text)] truncate">
                        {project.name || 'Tên ứng dụng'}
                      </div>
                      <div className="text-xs text-[var(--ap-muted)] mt-0.5 line-clamp-1 [overflow-wrap:anywhere]">
                        {project.tagline || 'Mô tả ngắn về ứng dụng…'}
                      </div>
                      <div className="text-xs text-[var(--ap-muted)] mt-0.5 tabular">
                        {st.label} • {platformLabel(project.platform, platforms)}
                      </div>
                    </div>
                  </div>
                  <UiButton variant="soft" size="sm" type="button">
                    {isLive ? 'Tải về' : 'Xem'}
                  </UiButton>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
