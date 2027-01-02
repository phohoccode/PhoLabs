import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  FileArchive,
  Folder,
  LayoutGrid,
  List,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
} from '@ui-sdk/react/dialog';
import { UiButton } from '@/components/ui/UiButton';
import { UiInput } from '@/components/ui/UiInput';
import { UiTabs, type UiTabOption } from '@/components/ui/UiTabs';
import { UiAlertDialog } from '@/components/ui/UiDialog';
import { api } from '@/lib/api';
import type { R2ExplorerObject, R2ExplorerPayload, R2UsageRef } from '@/lib/types';
import { formatBytes, formatDate } from '@/lib/format';
import { useToast } from '@/context/ToastContext';
import type { AdminOutletContext } from './AdminLayout';

type FileFilterMode = 'all' | 'images' | 'used' | 'orphan';
type ViewMode = 'table' | 'grid';

const ZOOM_STEPS = [1, 1.5, 2, 3] as const;

const FILTER_TABS: readonly UiTabOption<FileFilterMode>[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'images', label: 'Chỉ ảnh' },
  { value: 'used', label: 'Đang dùng' },
  { value: 'orphan', label: 'Không dùng' },
];

const VIEW_TABS: readonly UiTabOption<ViewMode>[] = [
  { value: 'table', label: 'Bảng', icon: <List className="w-3.5 h-3.5" /> },
  { value: 'grid', label: 'Lưới ảnh', icon: <LayoutGrid className="w-3.5 h-3.5" /> },
];

function roleLabel(role: R2UsageRef['role']): string {
  switch (role) {
    case 'icon':
      return 'Biểu tượng';
    case 'cover':
      return 'Ảnh bìa';
    case 'screenshot':
      return 'Ảnh màn hình';
    case 'release':
      return 'Bản phát hành';
    default:
      return role;
  }
}

function fileBasename(key: string): string {
  const parts = key.split('/');
  return parts[parts.length - 1] || key;
}

export function AdminR2Tab() {
  const { refreshOverview } = useOutletContext<AdminOutletContext>();
  const { showToast } = useToast();
  const [data, setData] = useState<R2ExplorerPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [cleaning, setCleaning] = useState(false);
  const [confirmKeys, setConfirmKeys] = useState<string[] | null>(null);

  // Filters & view mode
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<FileFilterMode>('all');
  const [selectedFolder, setSelectedFolder] = useState<string>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('table');

  // Lightbox state
  const [lightboxKey, setLightboxKey] = useState<string | null>(null);
  const [zoomIdx, setZoomIdx] = useState<number>(0);
  const [naturalDims, setNaturalDims] = useState<{ w: number; h: number } | null>(null);

  const loadExplorer = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getR2Explorer();
      setData(res);
    } catch {
      showToast('Không thể quét danh sách tệp lưu trữ.');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadExplorer();
  }, [loadExplorer]);

  const filteredObjects = useMemo(() => {
    const list = data?.objects ?? [];
    const q = searchQuery.trim().toLowerCase();
    return list.filter((obj) => {
      if (selectedFolder !== 'all' && obj.prefix !== selectedFolder) return false;
      if (filterMode === 'images' && !(obj.isImage && obj.previewUrl)) return false;
      if (filterMode === 'used' && obj.isOrphan) return false;
      if (filterMode === 'orphan' && !obj.isOrphan) return false;
      if (!q) return true;
      const usedHay = (obj.usedBy ?? [])
        .map((u) => `${u.projectName} ${u.projectSlug} ${roleLabel(u.role)} ${u.detail ?? ''}`)
        .join(' ');
      return `${obj.key} ${usedHay}`.toLowerCase().includes(q);
    });
  }, [data, selectedFolder, filterMode, searchQuery]);

  const previewableImages = useMemo(
    () => filteredObjects.filter((o) => o.isImage && Boolean(o.previewUrl)),
    [filteredObjects]
  );

  const activeLightboxIndex = useMemo(() => {
    if (!lightboxKey) return -1;
    return previewableImages.findIndex((img) => img.key === lightboxKey);
  }, [lightboxKey, previewableImages]);

  const activeLightboxObj: R2ExplorerObject | null =
    activeLightboxIndex >= 0 ? previewableImages[activeLightboxIndex] : null;

  const openLightbox = (obj: R2ExplorerObject) => {
    if (!obj.isImage || !obj.previewUrl) return;
    setLightboxKey(obj.key);
    setZoomIdx(0);
    setNaturalDims(null);
  };

  const stepLightbox = useCallback(
    (delta: -1 | 1) => {
      if (previewableImages.length <= 1 || activeLightboxIndex < 0) return;
      const nextIdx =
        (activeLightboxIndex + delta + previewableImages.length) % previewableImages.length;
      setLightboxKey(previewableImages[nextIdx].key);
      setZoomIdx(0);
      setNaturalDims(null);
    },
    [previewableImages, activeLightboxIndex]
  );

  useEffect(() => {
    if (!activeLightboxObj) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepLightbox(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepLightbox(-1);
      } else if (e.key === '+' || e.key === '=') {
        setZoomIdx((z) => Math.min(ZOOM_STEPS.length - 1, z + 1));
      } else if (e.key === '-') {
        setZoomIdx((z) => Math.max(0, z - 1));
      } else if (e.key === '0') {
        setZoomIdx(0);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [activeLightboxObj, stepLightbox]);

  const executeDelete = async () => {
    if (!confirmKeys || confirmKeys.length === 0) return;
    setCleaning(true);
    try {
      const res = await api.deleteR2Objects(confirmKeys);
      showToast(`Đã dọn ${res.deleted} tệp lưu trữ`);
      if (lightboxKey && confirmKeys.includes(lightboxKey)) {
        setLightboxKey(null);
      }
      setConfirmKeys(null);
      await Promise.all([loadExplorer(), refreshOverview()]);
    } catch {
      showToast('Xóa tệp lưu trữ thất bại.');
    } finally {
      setCleaning(false);
    }
  };

  const copyPreviewUrl = async (previewUrl: string) => {
    const fullUrl = previewUrl.startsWith('http')
      ? previewUrl
      : `${window.location.origin}${previewUrl}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      showToast('Đã sao chép liên kết ảnh', fullUrl);
    } catch {
      showToast('Không thể sao chép liên kết.');
    }
  };

  const orphanKeys = data?.objects.filter((o) => o.isOrphan).map((o) => o.key) ?? [];
  const zoomFactor = ZOOM_STEPS[zoomIdx] ?? 1;

  return (
    <div className="space-y-5">
      {/* Folder Summary Cards (clickable to filter) */}
      {data && data.folders.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {data.folders.map((folder) => {
            const active = selectedFolder === folder.prefix;
            return (
              <button
                key={folder.prefix}
                type="button"
                onClick={() => setSelectedFolder(active ? 'all' : folder.prefix)}
                className={`text-left rounded-xl p-3.5 border transition-all cursor-pointer ${
                  active
                    ? 'border-[#0071E3] bg-[var(--ap-blue-soft)] dark:border-[#2997FF]'
                    : 'border-[var(--ap-border)] bg-[var(--ap-bg-alt)] hover:border-[var(--ap-border-strong)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold truncate">
                    <Folder className="w-3.5 h-3.5 text-[var(--ap-blue)] shrink-0" />
                    <span className="truncate">{folder.prefix}</span>
                  </span>
                  {folder.orphanCount > 0 ? (
                    <span
                      className="text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0"
                      style={{ background: 'var(--ap-amber-bg)', color: 'var(--ap-amber)' }}
                    >
                      {folder.orphanCount} không dùng
                    </span>
                  ) : null}
                </div>
                <div className="text-base font-bold tabular">{formatBytes(folder.totalBytes)}</div>
                <div className="text-[11px] mt-0.5 tabular text-[var(--ap-muted)]">{folder.count} tệp</div>
              </button>
            );
          })}
        </div>
      ) : null}

      <div className="rounded-xl overflow-hidden border border-[var(--ap-border)] bg-[var(--ap-bg)]">
        {/* Header + Global Actions */}
        <div className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ap-border)]">
          <div className="min-w-0">
            <h2 className="text-base font-bold">
              Quản lý tệp lưu trữ ({data?.totalObjects ?? 0} tệp • {formatBytes(data?.totalBytes ?? 0)})
            </h2>
            <p className="text-[13px] mt-0.5 text-[var(--ap-muted)]">
              Xem trước ảnh trực tiếp, đối chiếu ứng dụng đang dùng và phóng to kiểm tra từng tệp.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <UiButton variant="outline" size="md" icon={<RefreshCw />} onClick={loadExplorer}>
              Quét lại
            </UiButton>
            {orphanKeys.length > 0 ? (
              <UiButton
                variant="danger"
                size="md"
                disabled={cleaning}
                icon={<AlertTriangle />}
                onClick={() => setConfirmKeys(orphanKeys)}
              >
                Dọn {orphanKeys.length} tệp không dùng ({formatBytes(data?.orphanBytes ?? 0)})
              </UiButton>
            ) : null}
          </div>
        </div>

        {/* Search + Filter + View Mode Toolbar */}
        <div className="px-4 py-3 border-b border-[var(--ap-border)] bg-[var(--ap-bg-alt)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
            <div className="w-full sm:w-64">
              <UiInput
                value={searchQuery}
                onValueChange={setSearchQuery}
                placeholder="Tìm theo đường dẫn, tên app…"
                aria-label="Tìm tệp lưu trữ"
                start={<Search />}
              />
            </div>

            <UiTabs
              aria-label="Lọc loại tệp"
              size="sm"
              value={filterMode}
              onValueChange={setFilterMode}
              options={FILTER_TABS}
            />

            {selectedFolder !== 'all' ? (
              <button
                type="button"
                onClick={() => setSelectedFolder('all')}
                className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full text-xs font-semibold bg-[var(--ap-blue-soft)] text-[var(--ap-blue)] cursor-pointer"
              >
                <span className="font-mono">{selectedFolder}</span>
                <X className="w-3.5 h-3.5" />
              </button>
            ) : null}
          </div>

          <div className="flex items-center justify-between lg:justify-end gap-3 shrink-0">
            <span className="text-xs text-[var(--ap-muted)] tabular">
              {filteredObjects.length} tệp
            </span>
            <UiTabs
              aria-label="Chế độ hiển thị"
              size="sm"
              value={viewMode}
              onValueChange={setViewMode}
              options={VIEW_TABS}
            />
          </div>
        </div>

        {/* Content Area */}
        {loading ? (
          <div className="p-8 text-center text-sm text-[var(--ap-muted)]">Đang quét danh sách tệp…</div>
        ) : !data || data.objects.length === 0 ? (
          <div className="p-8 text-center text-sm text-[var(--ap-muted)]">Kho lưu trữ hiện đang trống.</div>
        ) : filteredObjects.length === 0 ? (
          <div className="p-8 text-center text-sm text-[var(--ap-muted)]">
            Không có tệp nào khớp bộ lọc hiện tại.
          </div>
        ) : viewMode === 'table' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-[var(--ap-card)] text-[var(--ap-muted)] border-b border-[var(--ap-border)]">
                  <th className="py-3 pl-4 pr-2 font-semibold w-[80px]">Xem trước</th>
                  <th className="py-3 px-3 font-semibold">Đường dẫn tệp</th>
                  <th className="py-3 px-3 font-semibold whitespace-nowrap">Dung lượng</th>
                  <th className="py-3 px-3 font-semibold whitespace-nowrap">Ngày tải lên</th>
                  <th className="py-3 px-3 font-semibold whitespace-nowrap">Trạng thái</th>
                  <th className="py-3 pl-3 pr-4 font-semibold text-right whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ap-border)]">
                {filteredObjects.map((obj) => {
                  const canPreview = obj.isImage && Boolean(obj.previewUrl);
                  return (
                    <tr key={obj.key} className="hover:bg-[var(--ap-bg-alt)]/55 transition-colors">
                      <td className="py-2.5 pl-4 pr-2">
                        {canPreview ? (
                          <button
                            type="button"
                            onClick={() => openLightbox(obj)}
                            aria-label={`Phóng to ${obj.key}`}
                            className="group relative w-14 h-10 rounded-lg overflow-hidden border border-[var(--ap-border)] checker-bg cursor-zoom-in block shrink-0"
                          >
                            <img
                              src={obj.previewUrl!}
                              alt={fileBasename(obj.key)}
                              loading="lazy"
                              className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                            />
                            <span className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                              <ZoomIn className="w-4 h-4" />
                            </span>
                          </button>
                        ) : (
                          <div className="w-14 h-10 rounded-lg border border-[var(--ap-border)] bg-[var(--ap-card)] flex items-center justify-center text-[var(--ap-muted)] shrink-0">
                            <FileArchive className="w-4 h-4" />
                          </div>
                        )}
                      </td>

                      <td className="py-2.5 px-3 max-w-[380px]">
                        <div className="font-mono text-xs break-all text-[var(--ap-text)]">{obj.key}</div>
                        {obj.usedBy && obj.usedBy.length > 0 ? (
                          <div className="flex flex-wrap items-center gap-1 mt-1">
                            {obj.usedBy.map((u, i) => (
                              <span
                                key={`${u.projectSlug}-${u.role}-${i}`}
                                className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-[var(--ap-card)] text-[var(--ap-muted)]"
                              >
                                <span className="font-semibold text-[var(--ap-text)]">{u.projectName}</span>
                                <span>·</span>
                                <span>{roleLabel(u.role)}</span>
                                {u.detail ? <span>({u.detail})</span> : null}
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </td>

                      <td className="py-2.5 px-3 tabular whitespace-nowrap">{formatBytes(obj.size)}</td>
                      <td className="py-2.5 px-3 tabular whitespace-nowrap text-[var(--ap-muted)]">
                        {formatDate(obj.uploaded)}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {obj.isOrphan ? (
                          <span
                            className="px-2.5 py-0.5 rounded-full text-xs font-semibold"
                            style={{ background: 'var(--ap-amber-bg)', color: 'var(--ap-amber)' }}
                          >
                            Không dùng
                          </span>
                        ) : (
                          <span
                            className="px-2.5 py-0.5 rounded-full text-xs font-semibold"
                            style={{ background: 'var(--ap-green-bg)', color: 'var(--ap-green)' }}
                          >
                            Đang dùng
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 pl-3 pr-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {canPreview ? (
                            <UiButton
                              variant="outline"
                              size="sm"
                              aria-label={`Phóng to ${obj.key}`}
                              className="w-8 !px-0"
                              icon={<ZoomIn />}
                              onClick={() => openLightbox(obj)}
                            />
                          ) : null}
                          <UiButton
                            variant="danger"
                            size="sm"
                            disabled={cleaning}
                            aria-label={`Xóa ${obj.key}`}
                            className="w-8 !px-0"
                            icon={<Trash2 />}
                            onClick={() => setConfirmKeys([obj.key])}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          /* GRID VIEW */
          <div className="p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
            {filteredObjects.map((obj) => {
              const canPreview = obj.isImage && Boolean(obj.previewUrl);
              return (
                <div
                  key={obj.key}
                  className="rounded-xl overflow-hidden border border-[var(--ap-border)] bg-[var(--ap-bg-alt)] flex flex-col min-w-0"
                >
                  <div className="relative aspect-[16/10] border-b border-[var(--ap-border)] overflow-hidden checker-bg">
                    {canPreview ? (
                      <button
                        type="button"
                        onClick={() => openLightbox(obj)}
                        aria-label={`Phóng to ${obj.key}`}
                        className="group w-full h-full block cursor-zoom-in"
                      >
                        <img
                          src={obj.previewUrl!}
                          alt={fileBasename(obj.key)}
                          loading="lazy"
                          className="w-full h-full object-contain transition-transform duration-200 group-hover:scale-[1.03]"
                        />
                        <span className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                          <span className="w-9 h-9 rounded-full bg-black/55 backdrop-blur-sm flex items-center justify-center">
                            <ZoomIn className="w-4 h-4" />
                          </span>
                        </span>
                      </button>
                    ) : (
                      <div className="w-full h-full bg-[var(--ap-card)] flex flex-col items-center justify-center gap-1 text-[var(--ap-muted)]">
                        <FileArchive className="w-7 h-7 opacity-75" />
                        <span className="text-[11px] font-mono uppercase">
                          {fileBasename(obj.key).split('.').pop() || 'FILE'}
                        </span>
                      </div>
                    )}

                    <span
                      className="absolute top-2 left-2 text-[10px] font-semibold px-2 py-0.5 rounded-full backdrop-blur-sm"
                      style={
                        obj.isOrphan
                          ? { background: 'var(--ap-amber-bg)', color: 'var(--ap-amber)' }
                          : { background: 'var(--ap-green-bg)', color: 'var(--ap-green)' }
                      }
                    >
                      {obj.isOrphan ? 'Không dùng' : 'Đang dùng'}
                    </span>
                  </div>

                  <div className="p-3 flex-1 flex flex-col justify-between gap-2 min-w-0">
                    <div className="min-w-0 space-y-1">
                      <div
                        title={obj.key}
                        className="font-mono text-xs font-semibold text-[var(--ap-text)] truncate"
                      >
                        {fileBasename(obj.key)}
                      </div>
                      {obj.usedBy && obj.usedBy.length > 0 ? (
                        <div className="text-[11px] text-[var(--ap-muted)] truncate">
                          {obj.usedBy[0].projectName} · {roleLabel(obj.usedBy[0].role)}
                          {obj.usedBy.length > 1 ? ` (+${obj.usedBy.length - 1})` : ''}
                        </div>
                      ) : (
                        <div className="text-[11px] font-mono text-[var(--ap-muted)] truncate">
                          {obj.prefix}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[var(--ap-border)]">
                      <span className="text-[11px] tabular text-[var(--ap-muted)] truncate">
                        {formatBytes(obj.size)} • {formatDate(obj.uploaded)}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        {canPreview ? (
                          <button
                            type="button"
                            onClick={() => openLightbox(obj)}
                            aria-label={`Phóng to ${obj.key}`}
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--ap-muted)] hover:text-[var(--ap-blue)] hover:bg-[var(--ap-card)] cursor-pointer transition-colors"
                          >
                            <ZoomIn className="w-3.5 h-3.5" />
                          </button>
                        ) : null}
                        <button
                          type="button"
                          disabled={cleaning}
                          onClick={() => setConfirmKeys([obj.key])}
                          aria-label={`Xóa ${obj.key}`}
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--ap-red)] hover:bg-[var(--ap-red-bg)] cursor-pointer transition-colors disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* IMAGE ZOOM LIGHTBOX DIALOG (@ui-sdk/react/dialog) */}
      <Dialog
        open={activeLightboxObj !== null}
        onOpenChange={(open) => {
          if (!open) {
            setLightboxKey(null);
            setZoomIdx(0);
            setNaturalDims(null);
          }
        }}
      >
        <DialogBackdrop className="animate-dialog-backdrop fixed inset-0 z-[120] bg-black/90 backdrop-blur-md" />
        <DialogContent
          className="animate-fade-in fixed inset-0 z-[120] m-0 w-screen h-[100dvh] max-w-none max-h-none bg-black/92 backdrop-blur-md flex flex-col justify-between p-3 sm:p-5 outline-none text-white"
          onClick={() => setLightboxKey(null)}
        >
          {activeLightboxObj && activeLightboxObj.previewUrl ? (
            <>
              {/* Top Lightbox Header */}
              <div
                className="shrink-0 flex flex-wrap items-center justify-between gap-3"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <DialogTitle className="font-mono text-xs sm:text-sm font-semibold text-white break-all">
                      {activeLightboxObj.key}
                    </DialogTitle>
                    <span className="text-[11px] font-semibold tabular px-2 py-0.5 rounded-full bg-white/12 text-white/85 shrink-0">
                      {activeLightboxIndex + 1} / {previewableImages.length}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-white/70 tabular">
                    <span>{formatBytes(activeLightboxObj.size)}</span>
                    {naturalDims ? (
                      <>
                        <span>•</span>
                        <span>
                          {naturalDims.w} × {naturalDims.h} px
                        </span>
                      </>
                    ) : null}
                    <span>•</span>
                    <span>{formatDate(activeLightboxObj.uploaded)}</span>
                    {activeLightboxObj.usedBy && activeLightboxObj.usedBy.length > 0 ? (
                      <>
                        <span>•</span>
                        <span className="text-emerald-300 font-medium">
                          {activeLightboxObj.usedBy
                            .map((u) => `${u.projectName} (${roleLabel(u.role)})`)
                            .join(', ')}
                        </span>
                      </>
                    ) : (
                      <>
                        <span>•</span>
                        <span className="text-amber-300 font-medium">Chưa được sử dụng</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Zoom & File Actions */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <div className="inline-flex items-center rounded-full bg-white/10 border border-white/15 p-0.5">
                    <button
                      type="button"
                      disabled={zoomIdx === 0}
                      onClick={() => setZoomIdx((z) => Math.max(0, z - 1))}
                      aria-label="Thu nhỏ"
                      className="w-8 h-8 rounded-full flex items-center justify-center text-white hover:bg-white/15 disabled:opacity-35 cursor-pointer transition-colors"
                    >
                      <ZoomOut className="w-4 h-4" />
                    </button>
                    <span className="px-2 text-xs font-semibold tabular min-w-[46px] text-center">
                      {Math.round(zoomFactor * 100)}%
                    </span>
                    <button
                      type="button"
                      disabled={zoomIdx === ZOOM_STEPS.length - 1}
                      onClick={() => setZoomIdx((z) => Math.min(ZOOM_STEPS.length - 1, z + 1))}
                      aria-label="Phóng to"
                      className="w-8 h-8 rounded-full flex items-center justify-center text-white hover:bg-white/15 disabled:opacity-35 cursor-pointer transition-colors"
                    >
                      <ZoomIn className="w-4 h-4" />
                    </button>
                    {zoomIdx > 0 ? (
                      <button
                        type="button"
                        onClick={() => setZoomIdx(0)}
                        aria-label="Đặt lại tỷ lệ 100%"
                        title="Đặt lại 100%"
                        className="w-8 h-8 rounded-full flex items-center justify-center text-white hover:bg-white/15 cursor-pointer transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    ) : null}
                  </div>

                  <button
                    type="button"
                    onClick={() => copyPreviewUrl(activeLightboxObj.previewUrl!)}
                    aria-label="Sao chép liên kết ảnh"
                    title="Sao chép liên kết ảnh"
                    className="w-9 h-9 rounded-full bg-white/12 hover:bg-white/22 text-white flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <Copy className="w-4 h-4" />
                  </button>

                  <a
                    href={activeLightboxObj.previewUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Mở ảnh trong tab mới"
                    title="Mở ảnh gốc"
                    className="w-9 h-9 rounded-full bg-white/12 hover:bg-white/22 text-white flex items-center justify-center transition-colors"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>

                  <button
                    type="button"
                    onClick={() => setConfirmKeys([activeLightboxObj.key])}
                    aria-label="Xóa tệp ảnh này"
                    title="Xóa tệp này"
                    className="w-9 h-9 rounded-full bg-red-500/25 hover:bg-red-500/40 text-red-200 flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>

                  <DialogClose
                    aria-label="Đóng xem ảnh"
                    className="w-9 h-9 rounded-full bg-white/14 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </DialogClose>
                </div>
              </div>

              {/* Center Zoomable Image Stage */}
              <div
                className="relative flex-1 min-h-0 w-full my-3 overflow-auto flex items-center justify-center"
                onClick={(e) => e.stopPropagation()}
              >
                {previewableImages.length > 1 ? (
                  <>
                    <button
                      type="button"
                      aria-label="Ảnh trước"
                      onClick={() => stepLightbox(-1)}
                      className="fixed left-3 sm:left-5 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/14 hover:bg-white/28 text-white flex items-center justify-center cursor-pointer transition-colors backdrop-blur-sm"
                    >
                      <ChevronLeft className="w-6 h-6" />
                    </button>
                    <button
                      type="button"
                      aria-label="Ảnh tiếp theo"
                      onClick={() => stepLightbox(1)}
                      className="fixed right-3 sm:right-5 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/14 hover:bg-white/28 text-white flex items-center justify-center cursor-pointer transition-colors backdrop-blur-sm"
                    >
                      <ChevronRight className="w-6 h-6" />
                    </button>
                  </>
                ) : null}

                <div
                  className={`flex items-center justify-center p-4 ${
                    zoomFactor > 1 ? 'min-w-max min-h-max m-auto' : 'w-full h-full px-12 sm:px-16'
                  }`}
                >
                  <img
                    key={activeLightboxObj.key}
                    src={activeLightboxObj.previewUrl}
                    alt={activeLightboxObj.key}
                    onLoad={(e) => {
                      const img = e.currentTarget;
                      if (img.naturalWidth && img.naturalHeight) {
                        setNaturalDims({ w: img.naturalWidth, h: img.naturalHeight });
                      }
                    }}
                    onClick={() => setZoomIdx((z) => (z === 0 ? 2 : 0))}
                    style={
                      zoomFactor > 1 && naturalDims
                        ? {
                            width: `${Math.round(naturalDims.w * zoomFactor)}px`,
                            maxWidth: 'none',
                            maxHeight: 'none',
                          }
                        : zoomFactor > 1
                          ? {
                              transform: `scale(${zoomFactor})`,
                              transformOrigin: 'center center',
                            }
                          : undefined
                    }
                    className={`rounded-xl shadow-2xl checker-bg transition-all duration-200 select-none ${
                      zoomFactor > 1
                        ? 'cursor-zoom-out h-auto'
                        : 'cursor-zoom-in max-h-full max-w-full w-auto h-auto object-contain'
                    }`}
                  />
                </div>
              </div>

              {/* Bottom Hint Bar */}
              <div
                className="shrink-0 text-center text-[11px] text-white/55"
                onClick={(e) => e.stopPropagation()}
              >
                Bấm vào ảnh để phóng to 200% / thu nhỏ • Dùng phím ← → để chuyển ảnh, + / - để chỉnh độ phóng đại
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation AlertDialog */}
      <UiAlertDialog
        open={confirmKeys !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmKeys(null);
        }}
        title={`Xóa ${confirmKeys?.length ?? 0} tệp lưu trữ?`}
        description="Các tệp đã chọn sẽ bị xóa vĩnh viễn khỏi hệ thống và không thể khôi phục."
        confirmLabel={cleaning ? 'Đang xóa…' : 'Xác nhận xóa'}
        confirmDisabled={cleaning}
        onConfirm={executeDelete}
      />
    </div>
  );
}
