import { useMemo, useState } from 'react';
import {
  ChevronRight,
  Copy,
  Download,
  Github,
  LayoutGrid,
  List,
  Package,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from '@ui-sdk/react/accordion';
import { Button } from '@ui-sdk/react/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandItemIcon,
  CommandItemText,
  CommandList,
  CommandSeparator,
} from '@ui-sdk/react/command';
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
} from '@ui-sdk/react/dialog';
import { Input, InputClear, InputGroup } from '@ui-sdk/react/input';
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/react/segmented-control';
import { useShortcut, useShortcutHint } from '@ui-sdk/react/shortcuts';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider, useToast } from '@/context/ToastContext';
import { PublicHeader } from '@/components/PublicHeader';
import { AppIconSvg } from '@/components/AppIconSvg';
import type { Project, ReleaseWithProject, SiteSettings } from '@/lib/types';
import {
  formatBytes,
  formatDate,
  platformLabel,
  projectStatusMeta,
  releaseStatusMeta,
} from '@/lib/format';
import { renderSafeMarkdown } from '@/lib/markdown';

export interface StorefrontProps {
  settings: SiteSettings;
  projects: Project[];
  releases: ReleaseWithProject[];
  totalProjects: number;
  totalDownloads: number;
  altStoreSourceUrl: string;
}

type PlatformFilter = 'all' | 'ios' | 'macos' | 'windows' | 'web-cli';
type ReleaseStatusFilter = 'all' | 'live' | 'plan';

const PLATFORM_OPTIONS: readonly { value: PlatformFilter; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'ios', label: 'iOS' },
  { value: 'macos', label: 'macOS' },
  { value: 'windows', label: 'Windows' },
  { value: 'web-cli', label: 'Web/CLI' },
];

const RELEASE_STATUS_OPTIONS: readonly { value: ReleaseStatusFilter; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'live', label: 'Sẵn sàng' },
  { value: 'plan', label: 'Sắp có' },
];

function StorefrontContent({
  settings,
  projects,
  releases,
  totalProjects,
  totalDownloads,
  altStoreSourceUrl,
}: StorefrontProps) {
  const { showToast } = useToast();

  const spotlightList = useMemo(() => {
    const featured = projects.filter((p) => p.featured_in_hero);
    return (featured.length > 0 ? featured : projects).slice(0, 4);
  }, [projects]);

  const [spotlightSlug, setSpotlightSlug] = useState<string>(spotlightList[0]?.slug ?? '');
  const [platform, setPlatform] = useState<PlatformFilter>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [releaseStatus, setReleaseStatus] = useState<ReleaseStatusFilter>('all');
  const [commandOpen, setCommandOpen] = useState(false);

  useShortcut('mod+k', () => setCommandOpen(true), {
    description: 'Tìm kiếm nhanh ứng dụng và phiên bản',
  });
  const searchShortcut = useShortcutHint('mod+k');

  const activeSpotlight =
    spotlightList.find((p) => p.slug === spotlightSlug) ?? spotlightList[0] ?? null;

  const projectById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      const matchPlatform =
        platform === 'all' ||
        (platform === 'web-cli'
          ? p.platform === 'web' || p.platform === 'cli' || p.platform === 'lib'
          : p.platform === platform);
      if (!matchPlatform) return false;
      if (!q) return true;
      const hay = [p.name, p.tagline, p.platform, platformLabel(p.platform), ...p.tags]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [projects, platform, searchQuery]);

  const filteredReleases = useMemo(() => {
    if (releaseStatus === 'all') return releases;
    return releases.filter((r) => r.status === releaseStatus);
  }, [releases, releaseStatus]);

  const copyText = (value: string, title: string, desc?: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    showToast(title, desc);
  };

  const handleCommandAction = (value: string) => {
    setCommandOpen(false);
    if (value.startsWith('app:')) {
      window.location.href = `/projects/${value.slice(4)}`;
    } else if (value.startsWith('dl:')) {
      window.location.href = `/api/download/${value.slice(3)}`;
    } else if (value.startsWith('proj:')) {
      window.location.href = `/projects/${value.slice(5)}`;
    }
  };

  const cleanHeading = settings.hero_title.replace(/\r?\n+/g, ' ').trim();

  const spotlightLive =
    activeSpotlight?.latest_release?.status === 'live' && activeSpotlight.latest_release.r2_key
      ? activeSpotlight.latest_release
      : null;

  return (
    <div className="min-h-screen flex flex-col">
      <PublicHeader
        siteName={settings.site_name}
        githubUrl={settings.github_url}
        isHome={true}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-8 pb-16">
        {/* MASTHEAD */}
        <section
          className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 mb-6 border-b"
          style={{ borderColor: 'var(--ui-border)' }}
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5 mb-2">
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold"
                style={{
                  background: 'var(--status-live-bg)',
                  color: 'var(--status-live-fg)',
                }}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ background: 'var(--status-live-fg)' }}
                />
                <span>Miễn phí &amp; Mã nguồn mở</span>
              </span>
              <span
                className="text-xs font-medium tabular"
                style={{ color: 'var(--ui-muted-foreground)' }}
              >
                {totalProjects} ứng dụng • {totalDownloads.toLocaleString('vi-VN')} lượt tải
              </span>
            </div>
            <h1 className="text-2xl sm:text-[32px] font-bold tight leading-tight">
              {cleanHeading}
            </h1>
            <p
              className="text-xs sm:text-sm mt-1.5 max-w-2xl leading-relaxed"
              style={{ color: 'var(--ui-muted-foreground)' }}
            >
              {settings.hero_subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              onClick={() =>
                copyText(
                  altStoreSourceUrl,
                  'Đã sao chép AltStore Source',
                  altStoreSourceUrl
                )
              }
            >
              <Copy aria-hidden="true" />
              <span>AltStore Source</span>
            </Button>
            {settings.github_url ? (
              <Button render={<a href={settings.github_url} target="_blank" rel="noreferrer" />}>
                <Github aria-hidden="true" />
                <span>GitHub</span>
              </Button>
            ) : null}
          </div>
        </section>

        {/* SPOTLIGHT */}
        {activeSpotlight ? (
          <section className="mb-8" aria-label="Ứng dụng nổi bật">
            <div className="ui-card p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div
                  className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider"
                  style={{ color: 'var(--ui-primary)' }}
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Nổi bật</span>
                </div>

                {spotlightList.length > 1 ? (
                  <SegmentedControl
                    aria-label="Chọn ứng dụng nổi bật"
                    value={activeSpotlight.slug}
                    onValueChange={(next) => next && setSpotlightSlug(next)}
                  >
                    <SegmentedControlIndicator />
                    {spotlightList.map((sp) => (
                      <SegmentedControlItem key={sp.slug} value={sp.slug}>
                        {sp.name}
                      </SegmentedControlItem>
                    ))}
                  </SegmentedControl>
                ) : null}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                <div className="lg:col-span-8 flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  <a
                    href={`/projects/${activeSpotlight.slug}`}
                    className="shrink-0 hover:opacity-90 transition-opacity no-underline"
                  >
                    <AppIconSvg
                      name={activeSpotlight.name}
                      slug={activeSpotlight.slug}
                      iconUrl={activeSpotlight.icon_url}
                      accentGradient={activeSpotlight.accent_gradient}
                      size="lg"
                    />
                  </a>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <a
                        href={`/projects/${activeSpotlight.slug}`}
                        className="text-xl sm:text-2xl font-bold tight no-underline hover:underline"
                        style={{ color: 'var(--ui-foreground)' }}
                      >
                        {activeSpotlight.name}
                      </a>
                      <span
                        className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                        style={{
                          background: projectStatusMeta(activeSpotlight.status).bg,
                          color: projectStatusMeta(activeSpotlight.status).color,
                        }}
                      >
                        {projectStatusMeta(activeSpotlight.status).label}
                      </span>
                      <span
                        className="text-xs font-medium"
                        style={{ color: 'var(--ui-muted-foreground)' }}
                      >
                        {platformLabel(activeSpotlight.platform)}
                      </span>
                      {activeSpotlight.latest_release ? (
                        <span
                          className="text-xs font-mono tabular"
                          style={{ color: 'var(--ui-muted-foreground)' }}
                        >
                          v{activeSpotlight.latest_release.version}
                          {activeSpotlight.latest_release.file_size_bytes > 0
                            ? ` • ${formatBytes(activeSpotlight.latest_release.file_size_bytes)}`
                            : ''}
                        </span>
                      ) : null}
                    </div>

                    <p
                      className="text-xs sm:text-sm leading-relaxed line-clamp-2 max-w-xl"
                      style={{ color: 'var(--ui-muted-foreground)' }}
                    >
                      {activeSpotlight.tagline}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 mt-4">
                      {spotlightLive ? (
                        <Button
                          data-variant="solid"
                          render={<a href={`/api/download/${spotlightLive.id}`} />}
                        >
                          <Download aria-hidden="true" />
                          <span>Tải miễn phí v{spotlightLive.version}</span>
                        </Button>
                      ) : (
                        <Button
                          data-variant="solid"
                          render={<a href={`/projects/${activeSpotlight.slug}`} />}
                        >
                          Xem thông tin
                        </Button>
                      )}

                      <Button render={<a href={`/projects/${activeSpotlight.slug}`} />}>
                        <span>Chi tiết</span>
                        <ChevronRight aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Right Feature Preview */}
                <div className="hidden lg:block lg:col-span-4">
                  <a
                    href={`/projects/${activeSpotlight.slug}`}
                    className="block rounded-xl border overflow-hidden"
                    style={{
                      background: 'var(--ui-background)',
                      borderColor: 'var(--ui-border)',
                    }}
                  >
                    {activeSpotlight.cover_url ? (
                      <img
                        src={activeSpotlight.cover_url}
                        alt={activeSpotlight.name}
                        className="w-full h-[136px] object-cover"
                      />
                    ) : (
                      <div className="p-4 h-[136px] flex flex-col justify-between">
                        <div
                          className="flex items-center justify-between text-[11px] font-medium"
                          style={{ color: 'var(--ui-muted-foreground)' }}
                        >
                          <span>Điểm nổi bật</span>
                          <span
                            className="font-semibold"
                            style={{ color: 'var(--ui-foreground)' }}
                          >
                            {activeSpotlight.license || 'MIT'}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {(activeSpotlight.tags.length > 0
                            ? activeSpotlight.tags
                            : [platformLabel(activeSpotlight.platform), 'Offline', 'Miễn phí']
                          )
                            .slice(0, 4)
                            .map((t) => (
                              <span
                                key={t}
                                className="px-2 py-0.5 rounded-md text-[11px] font-medium border"
                                style={{
                                  background: 'var(--ui-surface)',
                                  borderColor: 'var(--ui-border)',
                                  color: 'var(--ui-foreground)',
                                }}
                              >
                                {t}
                              </span>
                            ))}
                        </div>
                        <div
                          className="flex items-center justify-between text-[11px]"
                          style={{ color: 'var(--ui-muted-foreground)' }}
                        >
                          <span>100% cục bộ • Không quảng cáo</span>
                          <span
                            className="font-semibold"
                            style={{ color: 'var(--ui-primary)' }}
                          >
                            Xem →
                          </span>
                        </div>
                      </div>
                    )}
                  </a>
                </div>
              </div>
            </div>
          </section>
        ) : null}

        {/* SEARCH + PLATFORM FILTER + VIEW MODE */}
        <section id="apps" className="scroll-mt-20">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-2 w-full lg:w-[400px] shrink-0">
              <InputGroup className="flex-1 min-w-0">
                <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
                <Input
                  type="search"
                  aria-label="Tìm kiếm ứng dụng"
                  placeholder="Tìm ứng dụng theo tên, nền tảng, tag…"
                  value={searchQuery}
                  onValueChange={setSearchQuery}
                />
                <InputClear aria-label="Xóa từ khóa tìm kiếm">
                  <X aria-hidden="true" />
                </InputClear>
              </InputGroup>

              <Button
                aria-label="Mở tìm kiếm nhanh ứng dụng và phiên bản"
                aria-keyshortcuts={searchShortcut.ariaKeyshortcuts}
                onClick={() => setCommandOpen(true)}
                className="shrink-0"
              >
                <span className="hidden sm:inline">Tìm nhanh</span>
                <kbd aria-hidden="true">{searchShortcut.text}</kbd>
              </Button>
            </div>

            <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2.5">
              <SegmentedControl
                aria-label="Lọc theo nền tảng"
                value={platform}
                onValueChange={(next) => next && setPlatform(next as PlatformFilter)}
              >
                <SegmentedControlIndicator />
                {PLATFORM_OPTIONS.map((opt) => (
                  <SegmentedControlItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SegmentedControlItem>
                ))}
              </SegmentedControl>

              <SegmentedControl
                aria-label="Chế độ hiển thị"
                value={viewMode}
                onValueChange={(next) => next && setViewMode(next as 'grid' | 'list')}
                className="hidden sm:inline-flex"
              >
                <SegmentedControlIndicator />
                <SegmentedControlItem value="grid" aria-label="Xem dạng lưới">
                  <LayoutGrid className="w-4 h-4" aria-hidden="true" />
                </SegmentedControlItem>
                <SegmentedControlItem value="list" aria-label="Xem dạng danh sách">
                  <List className="w-4 h-4" aria-hidden="true" />
                </SegmentedControlItem>
              </SegmentedControl>
            </div>
          </div>

          {/* APP CATALOG */}
          {filteredProjects.length === 0 ? (
            <div
              className="ui-card p-10 text-center text-xs"
              style={{ color: 'var(--ui-muted-foreground)' }}
            >
              Không tìm thấy ứng dụng nào khớp với bộ lọc hiện tại.
            </div>
          ) : (
            <div
              className={
                viewMode === 'grid'
                  ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'
                  : 'flex flex-col gap-3'
              }
            >
              {filteredProjects.map((project) => {
                const liveRel =
                  project.latest_release?.status === 'live' && project.latest_release.r2_key
                    ? project.latest_release
                    : null;
                const st = projectStatusMeta(project.status);

                return (
                  <article
                    key={project.id}
                    className="ui-card p-5 flex flex-col justify-between gap-4"
                  >
                    <div
                      className={
                        viewMode === 'list'
                          ? 'flex flex-col sm:flex-row sm:items-center justify-between gap-4'
                          : 'flex flex-col gap-3.5 flex-1'
                      }
                    >
                      {/* Top Header */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <a
                            href={`/projects/${project.slug}`}
                            className="shrink-0 hover:opacity-90 transition-opacity no-underline"
                          >
                            <AppIconSvg
                              name={project.name}
                              slug={project.slug}
                              iconUrl={project.icon_url}
                              accentGradient={project.accent_gradient}
                              size="md"
                            />
                          </a>
                          <div className="min-w-0">
                            <h2 className="text-base font-bold tight truncate">
                              <a
                                href={`/projects/${project.slug}`}
                                className="no-underline hover:underline"
                                style={{ color: 'var(--ui-foreground)' }}
                              >
                                {project.name}
                              </a>
                            </h2>
                            <div className="flex items-center gap-2 mt-1">
                              <span
                                className="px-2 py-0.5 rounded-full text-[11px] font-semibold"
                                style={{ background: st.bg, color: st.color }}
                              >
                                {st.label}
                              </span>
                              <span
                                className="text-[11px] font-medium"
                                style={{ color: 'var(--ui-muted-foreground)' }}
                              >
                                {platformLabel(project.platform)}
                              </span>
                            </div>
                          </div>
                        </div>

                        {viewMode === 'grid' ? (
                          <div className="shrink-0">
                            {liveRel ? (
                              <Button
                                data-variant="solid"
                                render={<a href={`/api/download/${liveRel.id}`} />}
                              >
                                Tải về
                              </Button>
                            ) : (
                              <Button render={<a href={`/projects/${project.slug}`} />}>
                                Chi tiết
                              </Button>
                            )}
                          </div>
                        ) : null}
                      </div>

                      {/* Tagline & Tags */}
                      <div className="flex-1 min-w-0">
                        <p
                          className="text-xs leading-relaxed line-clamp-2"
                          style={{ color: 'var(--ui-muted-foreground)' }}
                        >
                          {project.tagline}
                        </p>
                        {project.tags.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5 mt-3">
                            {project.tags.slice(0, 3).map((tag) => (
                              <span
                                key={tag}
                                className="px-2 py-0.5 rounded-md text-[11px] font-medium border"
                                style={{
                                  background: 'var(--ui-background)',
                                  borderColor: 'var(--ui-border)',
                                  color: 'var(--ui-muted-foreground)',
                                }}
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </div>

                      {viewMode === 'list' ? (
                        <div className="flex items-center gap-2 shrink-0">
                          {liveRel ? (
                            <Button
                              data-variant="solid"
                              render={<a href={`/api/download/${liveRel.id}`} />}
                            >
                              <Download aria-hidden="true" />
                              <span>Tải v{liveRel.version}</span>
                            </Button>
                          ) : null}
                          <Button render={<a href={`/projects/${project.slug}`} />}>
                            Chi tiết
                          </Button>
                        </div>
                      ) : null}
                    </div>

                    {/* Meta Footer */}
                    <div
                      className="flex items-center justify-between gap-2 pt-3 text-[11px] tabular border-t"
                      style={{
                        borderColor: 'var(--ui-border)',
                        color: 'var(--ui-muted-foreground)',
                      }}
                    >
                      <div className="flex items-center gap-2 truncate">
                        {project.latest_release ? (
                          <span
                            className="font-mono font-semibold"
                            style={{ color: 'var(--ui-foreground)' }}
                          >
                            v{project.latest_release.version}
                          </span>
                        ) : (
                          <span>{project.license || 'MIT'}</span>
                        )}
                        {liveRel && liveRel.file_size_bytes > 0 ? (
                          <span>• {formatBytes(liveRel.file_size_bytes)}</span>
                        ) : null}
                        {liveRel ? (
                          <span>
                            • {(project.total_downloads ?? 0).toLocaleString('vi-VN')} lượt tải
                          </span>
                        ) : null}
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {project.repo_url ? (
                          <a
                            href={project.repo_url}
                            target="_blank"
                            rel="noreferrer"
                            className="font-medium hover:underline"
                            style={{ color: 'var(--ui-muted-foreground)' }}
                          >
                            GitHub ↗
                          </a>
                        ) : null}
                        <a
                          href={`/projects/${project.slug}`}
                          className="font-semibold hover:underline"
                          style={{ color: 'var(--ui-primary)' }}
                        >
                          Xem ›
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* RECENT RELEASES */}
        <section id="releases" className="mt-14 scroll-mt-20">
          <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold tight">Phiên bản mới nhất</h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--ui-muted-foreground)' }}>
                Chọn từng phiên bản để xem ghi chú cập nhật, sao chép mã kiểm tra SHA-256 hoặc tải bộ cài đặt.
              </p>
            </div>

            <SegmentedControl
              aria-label="Lọc trạng thái phiên bản"
              value={releaseStatus}
              onValueChange={(next) => next && setReleaseStatus(next as ReleaseStatusFilter)}
            >
              <SegmentedControlIndicator />
              {RELEASE_STATUS_OPTIONS.map((opt) => (
                <SegmentedControlItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
          </div>

          {filteredReleases.length === 0 ? (
            <div
              className="ui-card p-8 text-center text-xs"
              style={{ color: 'var(--ui-muted-foreground)' }}
            >
              Chưa có phiên bản nào trong mục này.
            </div>
          ) : (
            <Accordion className="w-full ui-card overflow-hidden">
              {filteredReleases.map((rel) => {
                const isLive = rel.status === 'live';
                const st = releaseStatusMeta(rel.status);
                const proj = projectById.get(rel.project_id);
                return (
                  <AccordionItem key={rel.id} value={String(rel.id)} className="px-4">
                    <AccordionHeader>
                      <AccordionTrigger>
                        <div className="flex items-center gap-3 min-w-0 flex-1 pr-2">
                          <AppIconSvg
                            name={rel.project_name}
                            slug={rel.project_slug}
                            iconUrl={proj?.icon_url || ''}
                            accentGradient={proj?.accent_gradient || ''}
                            size="sm"
                          />
                          <div className="min-w-0 text-left">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-bold">{rel.project_name}</span>
                              <span
                                className="text-xs font-mono tabular"
                                style={{ color: 'var(--ui-muted-foreground)' }}
                              >
                                v{rel.version}
                              </span>
                              <span
                                className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                                style={{ background: st.bg, color: st.color }}
                              >
                                {st.label}
                              </span>
                            </div>
                            <div
                              className="flex flex-wrap items-center gap-2 text-[11px] mt-0.5 tabular font-normal"
                              style={{ color: 'var(--ui-muted-foreground)' }}
                            >
                              <span>{platformLabel(rel.project_platform)}</span>
                              <span>• {formatDate(rel.released_at)}</span>
                              {rel.file_size_bytes > 0 ? (
                                <span>• {formatBytes(rel.file_size_bytes)}</span>
                              ) : null}
                              {isLive ? (
                                <span>
                                  • {rel.download_count.toLocaleString('vi-VN')} lượt tải
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </div>
                      </AccordionTrigger>
                    </AccordionHeader>

                    <AccordionPanel>
                      <div className="space-y-3 pb-1">
                        {rel.changelog_md ? (
                          <div
                            className="ap-prose text-xs"
                            dangerouslySetInnerHTML={{
                              __html: renderSafeMarkdown(rel.changelog_md),
                            }}
                          />
                        ) : (
                          <p
                            className="text-xs"
                            style={{ color: 'var(--ui-muted-foreground)' }}
                          >
                            Bản phát hành {rel.project_name} v{rel.version}.
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {isLive && rel.r2_key ? (
                            <Button
                              data-variant="solid"
                              render={<a href={`/api/download/${rel.id}`} />}
                            >
                              <Download aria-hidden="true" />
                              <span>Tải về</span>
                            </Button>
                          ) : null}

                          {isLive && rel.sha256 ? (
                            <Button
                              onClick={() =>
                                copyText(
                                  rel.sha256,
                                  'Đã sao chép SHA-256',
                                  `${rel.sha256.slice(0, 20)}…`
                                )
                              }
                            >
                              <Copy aria-hidden="true" />
                              <span>SHA-256</span>
                            </Button>
                          ) : null}

                          <Button render={<a href={`/projects/${rel.project_slug}`} />}>
                            Xem ứng dụng
                          </Button>
                        </div>
                      </div>
                    </AccordionPanel>
                  </AccordionItem>
                );
              })}
            </Accordion>
          )}
        </section>
      </main>

      {/* COMMAND PALETTE DIALOG (Quick search across Apps & Releases) */}
      <Dialog open={commandOpen} onOpenChange={setCommandOpen}>
        <DialogBackdrop />
        <DialogContent className="w-[min(94vw,36rem)] p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <DialogTitle>Tìm kiếm nhanh</DialogTitle>
            <DialogClose aria-label="Đóng tìm kiếm">
              <X aria-hidden="true" />
            </DialogClose>
          </div>
          <Command onAction={handleCommandAction} className="w-full">
            <div>
              <Search aria-hidden="true" />
              <CommandInput
                aria-label="Tìm ứng dụng hoặc phiên bản"
                placeholder="Gõ tên ứng dụng, nền tảng hoặc số phiên bản…"
              />
            </div>
            <CommandEmpty>Không tìm thấy kết quả phù hợp.</CommandEmpty>
            <CommandList className="max-h-80 overflow-y-auto mt-2">
              <CommandGroup>
                <CommandGroupLabel>Ứng dụng</CommandGroupLabel>
                {projects.map((p) => (
                  <CommandItem
                    key={p.id}
                    value={`app:${p.slug}`}
                    label={p.name}
                    keywords={[p.tagline, p.platform, platformLabel(p.platform), ...p.tags]}
                  >
                    <CommandItemIcon>
                      <LayoutGrid aria-hidden="true" />
                    </CommandItemIcon>
                    <div className="min-w-0 flex-1">
                      <CommandItemText className="font-medium block truncate" />
                      <span
                        className="text-[11px] block truncate"
                        style={{ color: 'var(--ui-muted-foreground)' }}
                      >
                        {platformLabel(p.platform)} • {p.tagline}
                      </span>
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
              <CommandSeparator />
              <CommandGroup>
                <CommandGroupLabel>Phiên bản</CommandGroupLabel>
                {releases.map((r) => (
                  <CommandItem
                    key={r.id}
                    value={
                      r.status === 'live' && r.r2_key
                        ? `dl:${r.id}`
                        : `proj:${r.project_slug}`
                    }
                    label={`${r.project_name} v${r.version}`}
                    keywords={[r.project_name, r.version, r.file_name]}
                  >
                    <CommandItemIcon>
                      <Package aria-hidden="true" />
                    </CommandItemIcon>
                    <div className="min-w-0 flex-1">
                      <CommandItemText className="font-medium block truncate" />
                      <span
                        className="text-[11px] block truncate"
                        style={{ color: 'var(--ui-muted-foreground)' }}
                      >
                        {formatDate(r.released_at)}
                        {r.file_size_bytes > 0 ? ` • ${formatBytes(r.file_size_bytes)}` : ''}
                      </span>
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </DialogContent>
      </Dialog>

      {/* FOOTER */}
      <footer
        className="mt-auto py-7 px-4 sm:px-6 text-xs border-t"
        style={{
          borderColor: 'var(--ui-border)',
          color: 'var(--ui-muted-foreground)',
        }}
      >
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <span>{settings.footer_text}</span>
          <div className="flex items-center gap-4">
            {settings.github_url ? (
              <a
                href={settings.github_url}
                target="_blank"
                rel="noreferrer"
                style={{ color: 'var(--ui-foreground)' }}
              >
                GitHub
              </a>
            ) : null}
            <a href="/source.json" style={{ color: 'inherit' }}>
              AltStore Source
            </a>
            <a href="/sitemap.xml" style={{ color: 'inherit' }}>
              Sitemap
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function StorefrontApp(props: StorefrontProps) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <StorefrontContent {...props} />
      </ToastProvider>
    </ThemeProvider>
  );
}
