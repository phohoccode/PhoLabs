import { useCallback, useEffect, useMemo, useState, type DragEvent, type FormEvent } from 'react';
import { useOutletContext, useNavigate } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Download,
  Eye,
  EyeOff,
  GripVertical,
  ImagePlus,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import {
  FileInput,
  FileInputDropzone,
  FileInputTrigger,
} from '@ui-sdk/react/file-input';
import { UiButton } from '@/components/ui/UiButton';
import { UiInput } from '@/components/ui/UiInput';
import { UiTextarea } from '@/components/ui/UiTextarea';
import { UiSelect } from '@/components/ui/UiSelect';
import { UiAlertDialog, UiDialog } from '@/components/ui/UiDialog';
import { UiCheckbox, UiSwitch } from '@/components/ui/UiControls';
import { AppIconSvg } from '@/components/AppIconSvg';
import { GradientPicker } from '@/components/admin/GradientPicker';
import { ProjectLivePreview } from '@/components/admin/ProjectLivePreview';
import { api, ApiError } from '@/lib/api';
import type {
  CategoryItem,
  Platform,
  PlatformItem,
  Project,
  ProjectLayout,
  ProjectStatus,
} from '@/lib/types';
import { categoryLabel, platformLabel, projectStatusMeta, slugify, formatBytes } from '@/lib/format';
import { optimizeImageForUpload } from '@/lib/imageOptimize';
import { useToast } from '@/context/ToastContext';
import type { AdminOutletContext } from './AdminLayout';

const FALLBACK_PLATFORM_OPTIONS: { value: Platform; label: string }[] = [
  { value: 'ios', label: 'iPhone / iOS' },
  { value: 'macos', label: 'macOS' },
  { value: 'windows', label: 'Windows' },
  { value: 'android', label: 'Android' },
  { value: 'web', label: 'Web App' },
  { value: 'cli', label: 'CLI / Terminal' },
  { value: 'lib', label: 'Thư viện' },
];

const FALLBACK_CATEGORY_OPTIONS: { value: string; label: string }[] = [
  { value: 'utilities', label: 'Tiện ích' },
  { value: 'photo-video', label: 'Ảnh & Video' },
  { value: 'productivity', label: 'Năng suất' },
  { value: 'security', label: 'Bảo mật' },
  { value: 'developer', label: 'Lập trình' },
  { value: 'system', label: 'Hệ thống' },
];

const STATUS_OPTIONS: { value: ProjectStatus; label: string }[] = [
  { value: 'live', label: 'Miễn phí' },
  { value: 'beta', label: 'Thử nghiệm' },
  { value: 'plan', label: 'Sắp ra mắt' },
  { value: 'draft', label: 'Bản nháp' },
  { value: 'archived', label: 'Lưu trữ' },
];

interface ProjectFormState {
  name: string;
  slug: string;
  tagline: string;
  description_md: string;
  platform: Platform;
  category_slug: string;
  tagsText: string;
  status: ProjectStatus;
  layout: ProjectLayout;
  featured_in_hero: boolean;
  repo_url: string;
  license: string;
  icon_key: string;
  icon_url: string;
  cover_key: string;
  cover_url: string;
  screenshot_keys: string[];
  screenshot_urls: string[];
  accent_gradient: string;
  is_visible: boolean;
}

const EMPTY_FORM: ProjectFormState = {
  name: '',
  slug: '',
  tagline: '',
  description_md: '',
  platform: 'ios',
  category_slug: 'utilities',
  tagsText: '',
  status: 'live',
  layout: 'half',
  featured_in_hero: false,
  repo_url: '',
  license: 'MIT',
  icon_key: '',
  icon_url: '',
  cover_key: '',
  cover_url: '',
  screenshot_keys: [],
  screenshot_urls: [],
  accent_gradient: 'linear-gradient(145deg, #0071E3, #2997FF)',
  is_visible: true,
};

export function AdminProjectsTab() {
  const { overview, refreshOverview } = useOutletContext<AdminOutletContext>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [projects, setProjects] = useState<Project[]>([]);
  const [platforms, setPlatforms] = useState<PlatformItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [form, setForm] = useState<ProjectFormState>(EMPTY_FORM);
  const [mobilePane, setMobilePane] = useState<'edit' | 'preview'>('edit');
  const [uploadingMedia, setUploadingMedia] = useState<'icon' | 'cover' | 'screenshot' | null>(null);
  const [uploadStatusText, setUploadStatusText] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [deleteWithR2, setDeleteWithR2] = useState(true);
  const [deleting, setDeleting] = useState(false);

  const [dragId, setDragId] = useState<number | null>(null);

  const platformOptions = useMemo(() => {
    const base =
      platforms.length > 0
        ? platforms.map((p) => ({ value: p.slug, label: p.name }))
        : FALLBACK_PLATFORM_OPTIONS;
    if (form.platform && !base.some((o) => o.value === form.platform)) {
      return [...base, { value: form.platform, label: platformLabel(form.platform, platforms) }];
    }
    return base;
  }, [platforms, form.platform]);

  const categoryOptions = useMemo(() => {
    const base =
      categories.length > 0
        ? categories.map((c) => ({ value: c.slug, label: c.name }))
        : FALLBACK_CATEGORY_OPTIONS;
    if (form.category_slug && !base.some((o) => o.value === form.category_slug)) {
      return [...base, { value: form.category_slug, label: categoryLabel(form.category_slug, categories) }];
    }
    return base;
  }, [categories, form.category_slug]);

  const previewProject = useMemo<Project>(() => {
    const tags = form.tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    return {
      id: editingId ?? 0,
      slug: form.slug.trim() || slugify(form.name) || 'preview',
      name: form.name.trim(),
      tagline: form.tagline.trim(),
      description_md: form.description_md,
      platform: form.platform,
      category_slug: form.category_slug || 'utilities',
      tags,
      status: form.status,
      layout: form.layout,
      featured_in_hero: form.featured_in_hero,
      repo_url: form.repo_url.trim(),
      license: form.license.trim() || 'MIT',
      icon_key: form.icon_key,
      icon_url: form.icon_url,
      cover_key: form.cover_key,
      cover_url: form.cover_url,
      screenshot_keys: form.screenshot_keys,
      screenshot_urls: form.screenshot_urls,
      accent_gradient: form.accent_gradient.trim(),
      sort_order: 0,
      is_visible: form.is_visible,
      created_at: '',
      updated_at: '',
    };
  }, [editingId, form]);

  const loadProjects = useCallback(async () => {
    try {
      const [res, tax] = await Promise.all([
        api.getAdminProjects(),
        api.getAdminTaxonomy().catch(() => ({ platforms: [], categories: [] })),
      ]);
      setProjects(res.projects);
      setPlatforms(tax.platforms);
      setCategories(tax.categories);
    } catch {
      showToast('Không thể tải danh sách dự án.');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const openCreate = () => {
    setEditingId(null);
    setSlugTouched(false);
    setForm({
      ...EMPTY_FORM,
      platform: platforms[0]?.slug || 'ios',
      category_slug: categories[0]?.slug || 'utilities',
    });
    setMobilePane('edit');
    setModalOpen(true);
  };

  const openEdit = (p: Project) => {
    setEditingId(p.id);
    setSlugTouched(true);
    setForm({
      name: p.name,
      slug: p.slug,
      tagline: p.tagline,
      description_md: p.description_md,
      platform: p.platform,
      category_slug: p.category_slug || 'utilities',
      tagsText: p.tags.join(', '),
      status: p.status,
      layout: p.layout,
      featured_in_hero: p.featured_in_hero,
      repo_url: p.repo_url,
      license: p.license || 'MIT',
      icon_key: p.icon_key,
      icon_url: p.icon_url,
      cover_key: p.cover_key,
      cover_url: p.cover_url,
      screenshot_keys: p.screenshot_keys ?? [],
      screenshot_urls: p.screenshot_urls ?? [],
      accent_gradient: p.accent_gradient,
      is_visible: p.is_visible,
    });
    setMobilePane('edit');
    setModalOpen(true);
  };

  const validateImageFile = (file: File): string | null => {
    if (!file.type.startsWith('image/')) {
      return `Tệp "${file.name}" không phải là hình ảnh hợp lệ.`;
    }
    if (file.size <= 0 || file.size > 10 * 1024 * 1024) {
      return `Ảnh "${file.name}" phải nhỏ hơn 10 MB.`;
    }
    return null;
  };

  const handleMediaUpload = async (file: File | undefined, kind: 'icon' | 'cover') => {
    if (!file) return;
    const errMsg = validateImageFile(file);
    if (errMsg) {
      showToast(errMsg);
      return;
    }
    setUploadingMedia(kind);
    setUploadStatusText(kind === 'icon' ? 'Đang tối ưu & tải biểu tượng…' : 'Đang tối ưu & tải ảnh bìa…');
    try {
      const slug = form.slug || slugify(form.name) || 'project';
      const opt = await optimizeImageForUpload(file, kind);
      const uploaded = await api.uploadMedia(opt.file, slug, kind);
      setForm((prev) =>
        kind === 'icon'
          ? { ...prev, icon_key: uploaded.key, icon_url: uploaded.url }
          : { ...prev, cover_key: uploaded.key, cover_url: uploaded.url }
      );
      const sizeNote = opt.converted
        ? `${formatBytes(opt.originalSize)} → ${formatBytes(opt.optimizedSize)}`
        : formatBytes(uploaded.size);
      showToast(`Đã tải lên ${kind === 'icon' ? 'biểu tượng' : 'ảnh bìa'}`, sizeNote);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Tải ảnh thất bại.');
    } finally {
      setUploadingMedia(null);
      setUploadStatusText('');
    }
  };

  const handleScreenshotsUpload = async (files: FileList | File[] | null) => {
    if (!files || files.length === 0) return;
    const remainingSlots = Math.max(0, 12 - form.screenshot_keys.length);
    if (remainingSlots === 0) {
      showToast('Đã đạt giới hạn 12 ảnh giao diện cho mỗi ứng dụng.');
      return;
    }
    const validFiles: File[] = [];
    for (const f of Array.from(files)) {
      const errMsg = validateImageFile(f);
      if (errMsg) {
        showToast(errMsg);
      } else {
        validFiles.push(f);
      }
    }
    const queue = validFiles.slice(0, remainingSlots);
    if (queue.length === 0) return;

    setUploadingMedia('screenshot');
    setUploadStatusText(`Đang tối ưu & tải 0/${queue.length} ảnh…`);
    try {
      const slug = form.slug || slugify(form.name) || 'project';
      const results = new Array<{ key: string; url: string; orig: number; opt: number }>(queue.length);
      let nextIdx = 0;
      let completed = 0;
      const concurrency = Math.min(4, queue.length);

      const worker = async () => {
        while (nextIdx < queue.length) {
          const i = nextIdx++;
          const opt = await optimizeImageForUpload(queue[i], 'screenshot');
          const res = await api.uploadMedia(opt.file, slug, 'screenshot');
          results[i] = {
            key: res.key,
            url: res.url,
            orig: opt.originalSize,
            opt: opt.optimizedSize,
          };
          completed += 1;
          setUploadStatusText(`Đang tối ưu & tải ${completed}/${queue.length} ảnh…`);
        }
      };

      await Promise.all(Array.from({ length: concurrency }, () => worker()));

      const uploadedKeys = results.map((r) => r.key);
      const uploadedUrls = results.map((r) => r.url);
      const totalOrig = results.reduce((s, r) => s + r.orig, 0);
      const totalOpt = results.reduce((s, r) => s + r.opt, 0);

      setForm((prev) => ({
        ...prev,
        screenshot_keys: [...prev.screenshot_keys, ...uploadedKeys],
        screenshot_urls: [...prev.screenshot_urls, ...uploadedUrls],
      }));
      const savedNote =
        totalOpt < totalOrig
          ? `${formatBytes(totalOrig)} → ${formatBytes(totalOpt)}`
          : formatBytes(totalOpt);
      showToast(`Đã thêm ${uploadedKeys.length} ảnh giao diện`, savedNote);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Tải ảnh giao diện thất bại.');
    } finally {
      setUploadingMedia(null);
      setUploadStatusText('');
    }
  };

  const moveScreenshot = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= form.screenshot_keys.length) return;
    setForm((prev) => {
      const nextKeys = [...prev.screenshot_keys];
      const nextUrls = [...prev.screenshot_urls];
      const [mk] = nextKeys.splice(index, 1);
      const [mu] = nextUrls.splice(index, 1);
      nextKeys.splice(target, 0, mk);
      nextUrls.splice(target, 0, mu);
      return { ...prev, screenshot_keys: nextKeys, screenshot_urls: nextUrls };
    });
  };

  const removeScreenshot = (index: number) => {
    setForm((prev) => ({
      ...prev,
      screenshot_keys: prev.screenshot_keys.filter((_, i) => i !== index),
      screenshot_urls: prev.screenshot_urls.filter((_, i) => i !== index),
    }));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim().toLowerCase(),
        tagline: form.tagline.trim(),
        description_md: form.description_md,
        platform: form.platform,
        category_slug: form.category_slug || 'utilities',
        tags: form.tagsText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        status: form.status,
        layout: form.layout,
        featured_in_hero: form.featured_in_hero,
        repo_url: form.repo_url.trim(),
        license: form.license.trim() || 'MIT',
        icon_key: form.icon_key,
        cover_key: form.cover_key,
        screenshot_keys: form.screenshot_keys,
        accent_gradient: form.accent_gradient.trim(),
        is_visible: form.is_visible,
      };

      if (editingId) {
        await api.updateProject(editingId, payload);
        showToast(`Đã cập nhật ${payload.name}`);
      } else {
        await api.createProject(payload);
        showToast(`Đã tạo dự án ${payload.name}`);
      }
      setModalOpen(false);
      await Promise.all([loadProjects(), refreshOverview()]);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Không thể lưu dự án.');
    } finally {
      setSaving(false);
    }
  };

  const toggleVisibility = async (p: Project) => {
    try {
      await api.updateProject(p.id, { is_visible: !p.is_visible });
      showToast(p.is_visible ? `Đã ẩn ${p.name}` : `Đã hiển thị ${p.name}`);
      await Promise.all([loadProjects(), refreshOverview()]);
    } catch {
      showToast('Không thể đổi trạng thái hiển thị.');
    }
  };

  const persistOrder = async (nextList: Project[]) => {
    setProjects(nextList);
    try {
      await api.reorderProjects(nextList.map((p) => p.id));
      showToast('Đã lưu thứ tự hiển thị');
    } catch {
      showToast('Lưu thứ tự thất bại.');
      loadProjects();
    }
  };

  const moveItem = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= projects.length) return;
    const copy = [...projects];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    persistOrder(copy);
  };

  const handleDrop = (e: DragEvent, targetId: number) => {
    e.preventDefault();
    if (dragId === null || dragId === targetId) return;
    const fromIdx = projects.findIndex((p) => p.id === dragId);
    const toIdx = projects.findIndex((p) => p.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const copy = [...projects];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    setDragId(null);
    persistOrder(copy);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await api.deleteProject(deleteTarget.id, deleteWithR2);
      showToast(
        deleteWithR2
          ? `Đã xóa ${deleteTarget.name} & ${res.deletedR2Count} tệp lưu trữ`
          : `Đã xóa ${deleteTarget.name}`
      );
      setDeleteTarget(null);
      await Promise.all([loadProjects(), refreshOverview()]);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Xóa dự án thất bại.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <div className="rounded-xl overflow-hidden border border-[var(--ap-border)] bg-[var(--ap-bg)]">
        <div className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ap-border)]">
          <div>
            <h2 className="text-base font-bold">Danh sách Dự án ({projects.length})</h2>
            <p className="text-[13px] mt-0.5 text-[var(--ap-muted)]">
              Kéo thả hoặc dùng nút mũi tên để sắp xếp thứ tự hiển thị ngoài Trang chủ.
            </p>
          </div>
          <UiButton variant="primary" size="md" icon={<Plus />} onClick={openCreate}>
            Thêm dự án
          </UiButton>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-[var(--ap-muted)]">Đang tải danh sách dự án…</div>
        ) : projects.length === 0 ? (
          <div className="p-10 text-center text-xs text-[var(--ap-muted)]">
            Chưa có dự án nào. Bấm <strong>Thêm dự án</strong> để tạo mới.
          </div>
        ) : (
          <div className="divide-y divide-[var(--ap-border)]">
            {projects.map((p, idx) => {
              const st = projectStatusMeta(p.status);
              return (
                <div
                  key={p.id}
                  draggable
                  onDragStart={() => setDragId(p.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => handleDrop(e, p.id)}
                  className="px-4 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors"
                  style={{
                    opacity: p.is_visible ? 1 : 0.6,
                    background: dragId === p.id ? 'var(--ap-card)' : 'transparent',
                  }}
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <span title="Kéo thả để sắp xếp" className="cursor-grab pt-1 sm:pt-0 shrink-0 text-[var(--ap-muted)]">
                      <GripVertical className="w-4 h-4" />
                    </span>

                    <AppIconSvg
                      name={p.name}
                      slug={p.slug}
                      iconUrl={p.icon_url}
                      accentGradient={p.accent_gradient}
                      size="sm"
                    />

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[15px] font-bold [overflow-wrap:anywhere]">{p.name}</span>
                        <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-[var(--ap-card)] text-[var(--ap-muted)]">
                          /{p.slug}
                        </span>
                        <span
                          className="text-xs font-semibold px-2.5 py-0.5 rounded-full"
                          style={{ background: st.bg, color: st.color }}
                        >
                          {st.label}
                        </span>
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-[var(--ap-card)] text-[var(--ap-muted)]">
                          {platformLabel(p.platform, platforms)}
                        </span>
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-[var(--ap-card)] text-[var(--ap-muted)]">
                          {categoryLabel(p.category_slug || 'utilities', categories)}
                        </span>
                        {p.featured_in_hero ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[var(--ap-blue-soft)] text-[var(--ap-blue)]">
                            <Sparkles className="w-3 h-3" />
                            <span>Nổi bật</span>
                          </span>
                        ) : null}
                      </div>
                      <p className="text-[13px] mt-1 line-clamp-1 text-[var(--ap-muted)] [overflow-wrap:anywhere]">
                        {p.tagline}
                      </p>
                      <div className="text-xs mt-1 tabular text-[var(--ap-muted)]">
                        {p.release_count ?? 0} releases • {(p.total_downloads ?? 0).toLocaleString('vi-VN')} lượt tải
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 self-end lg:self-center">
                    <UiButton
                      variant="outline"
                      size="sm"
                      disabled={idx === 0}
                      aria-label="Đẩy lên"
                      className="w-8 !px-0"
                      icon={<ArrowUp />}
                      onClick={() => moveItem(idx, -1)}
                    />
                    <UiButton
                      variant="outline"
                      size="sm"
                      disabled={idx === projects.length - 1}
                      aria-label="Đẩy xuống"
                      className="w-8 !px-0"
                      icon={<ArrowDown />}
                      onClick={() => moveItem(idx, 1)}
                    />
                    <UiButton
                      variant="outline"
                      size="sm"
                      aria-label={p.is_visible ? 'Ẩn khỏi Trang chủ' : 'Hiện trên Trang chủ'}
                      className="w-8 !px-0"
                      icon={p.is_visible ? <Eye /> : <EyeOff />}
                      onClick={() => toggleVisibility(p)}
                    />
                    <UiButton variant="soft" size="sm" icon={<Pencil />} onClick={() => openEdit(p)}>
                      Sửa
                    </UiButton>
                    <UiButton
                      variant="danger"
                      size="sm"
                      aria-label={`Xóa ${p.name}`}
                      className="w-8 !px-0"
                      icon={<Trash2 />}
                      onClick={() => {
                        setDeleteTarget(p);
                        setDeleteWithR2(true);
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Fullscreen Split Create / Edit Dialog with Live Preview */}
      <UiDialog
        open={modalOpen}
        onOpenChange={setModalOpen}
        fullscreen
        title={editingId ? `Chỉnh sửa: ${form.name || 'Dự án'}` : 'Thêm dự án mới'}
        description="Tinh chỉnh thông tin bên trái và xem trước trực tiếp bên phải."
        headerActions={
          <>
            <UiButton type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Hủy
            </UiButton>
            <UiButton
              type="submit"
              form="admin-project-form"
              variant="primary"
              size="sm"
              disabled={saving || uploadingMedia !== null}
            >
              {saving ? 'Đang lưu…' : editingId ? 'Lưu thay đổi' : 'Tạo dự án'}
            </UiButton>
          </>
        }
      >
        {/* Mobile-only Sticky Mode Switcher ('Chỉnh sửa' | 'Xem trước') */}
        <div className="lg:hidden shrink-0 px-4 py-2 border-b border-[var(--ap-border)] bg-[var(--ap-bg-alt)] flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMobilePane('edit')}
            className={`flex-1 h-9 rounded-xl text-sm font-semibold cursor-pointer transition-all ${
              mobilePane === 'edit'
                ? 'bg-[var(--ap-card-strong)] text-[var(--ap-blue)] shadow-xs border border-[var(--ap-border)]'
                : 'text-[var(--ap-muted)]'
            }`}
          >
            Chỉnh sửa
          </button>
          <button
            type="button"
            onClick={() => setMobilePane('preview')}
            className={`flex-1 h-9 rounded-xl text-sm font-semibold cursor-pointer transition-all ${
              mobilePane === 'preview'
                ? 'bg-[var(--ap-card-strong)] text-[var(--ap-blue)] shadow-xs border border-[var(--ap-border)]'
                : 'text-[var(--ap-muted)]'
            }`}
          >
            Xem trước
          </button>
        </div>

        {/* 45% Form / 55% Live Preview Split Layout (independent scroll per column) */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[minmax(420px,45%)_1fr] overflow-hidden">
          {/* LEFT PANE: FORM EDITOR */}
          <div
            className={`min-h-0 overflow-y-auto px-4 sm:px-6 py-5 lg:border-r lg:border-[var(--ap-border)] ${
              mobilePane === 'edit' ? 'block' : 'hidden lg:block'
            }`}
          >
            <form id="admin-project-form" onSubmit={handleSave} className="space-y-4 text-sm max-w-2xl">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">Tên dự án *</label>
                  <UiInput
                    required
                    value={form.name}
                    onValueChange={(val) =>
                      setForm((prev) => ({
                        ...prev,
                        name: val,
                        slug: slugTouched ? prev.slug : slugify(val),
                      }))
                    }
                    placeholder="VD: IClipVault"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">Đường dẫn ứng dụng *</label>
                  <UiInput
                    required
                    value={form.slug}
                    onValueChange={(val) => {
                      setSlugTouched(true);
                      setForm((prev) => ({ ...prev, slug: val.toLowerCase() }));
                    }}
                    placeholder="iclipvault"
                    inputClassName="font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">Mô tả ngắn *</label>
                <UiTextarea
                  required
                  rows={2}
                  value={form.tagline}
                  onValueChange={(val) => setForm((prev) => ({ ...prev, tagline: val }))}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <UiSelect
                  label="Nền tảng"
                  value={form.platform}
                  onValueChange={(v) => v && setForm((prev) => ({ ...prev, platform: v as Platform }))}
                  options={platformOptions}
                />
                <UiSelect
                  label="Thể loại"
                  value={form.category_slug}
                  onValueChange={(v) => v && setForm((prev) => ({ ...prev, category_slug: v }))}
                  options={categoryOptions}
                />
                <UiSelect
                  label="Trạng thái"
                  value={form.status}
                  onValueChange={(v) => v && setForm((prev) => ({ ...prev, status: v as ProjectStatus }))}
                  options={STATUS_OPTIONS}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">
                    Thẻ từ khóa (cách nhau dấu phẩy)
                  </label>
                  <UiInput
                    value={form.tagsText}
                    onValueChange={(val) => setForm((prev) => ({ ...prev, tagsText: val }))}
                    placeholder="Tiện ích, Ngoại tuyến, Nhanh gọn"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">Giấy phép</label>
                  <UiInput
                    value={form.license}
                    onValueChange={(val) => setForm((prev) => ({ ...prev, license: val }))}
                    placeholder="MIT"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">Liên kết GitHub</label>
                <UiInput
                  value={form.repo_url}
                  onValueChange={(val) => setForm((prev) => ({ ...prev, repo_url: val }))}
                  placeholder="https://github.com/phohoccode/..."
                />
              </div>

              {/* Visual Gradient Palette Picker */}
              <GradientPicker
                value={form.accent_gradient}
                onChange={(val) => setForm((prev) => ({ ...prev, accent_gradient: val }))}
              />

              {/* Media Uploads with @ui-sdk FileInput Drag & Drop Support */}
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* Icon Dropzone */}
                  <FileInput
                    accept="image/*"
                    value={[]}
                    onValueChange={(files) => {
                      if (files[0]) void handleMediaUpload(files[0], 'icon');
                    }}
                  >
                    <FileInputDropzone className="rounded-xl p-3.5 border border-[var(--ap-border)] bg-[var(--ap-card)] transition-colors data-[dragging]:border-dashed data-[dragging]:border-[var(--ap-blue)] data-[dragging]:bg-[var(--ap-blue-soft)]">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-semibold">Biểu tượng ứng dụng</span>
                        {form.icon_key ? (
                          <button
                            type="button"
                            onClick={() => setForm((p) => ({ ...p, icon_key: '', icon_url: '' }))}
                            className="text-xs cursor-pointer text-[var(--ap-red)]"
                          >
                            Gỡ ảnh
                          </button>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-3">
                        {form.icon_url ? (
                          <img src={form.icon_url} alt="icon" className="app-squircle w-12 h-12 object-cover shrink-0" />
                        ) : (
                          <div className="app-squircle w-12 h-12 flex items-center justify-center bg-[var(--ap-card-strong)] text-[var(--ap-muted)] shrink-0">
                            <ImagePlus className="w-5 h-5" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1 space-y-1">
                          <FileInputTrigger className="inline-flex px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer border border-[var(--ap-border)] bg-[var(--ap-card-strong)] hover:border-[var(--ap-border-strong)] transition-colors">
                            {uploadingMedia === 'icon' ? uploadStatusText || 'Đang tải…' : 'Chọn biểu tượng'}
                          </FileInputTrigger>
                          <div className="text-[11px] text-[var(--ap-muted)]">
                            Hoặc kéo thả ảnh vào khung này
                          </div>
                        </div>
                      </div>
                    </FileInputDropzone>
                  </FileInput>

                  {/* Cover 16:9 Dropzone */}
                  <FileInput
                    accept="image/*"
                    value={[]}
                    onValueChange={(files) => {
                      if (files[0]) void handleMediaUpload(files[0], 'cover');
                    }}
                  >
                    <FileInputDropzone className="rounded-xl p-3.5 border border-[var(--ap-border)] bg-[var(--ap-card)] transition-colors data-[dragging]:border-dashed data-[dragging]:border-[var(--ap-blue)] data-[dragging]:bg-[var(--ap-blue-soft)]">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-semibold">Ảnh bìa 16:9</span>
                        {form.cover_key ? (
                          <button
                            type="button"
                            onClick={() => setForm((p) => ({ ...p, cover_key: '', cover_url: '' }))}
                            className="text-xs cursor-pointer text-[var(--ap-red)]"
                          >
                            Gỡ ảnh
                          </button>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-3">
                        {form.cover_url ? (
                          <img src={form.cover_url} alt="cover" className="w-16 h-12 rounded-xl object-cover shrink-0" />
                        ) : (
                          <div className="w-16 h-12 rounded-xl flex items-center justify-center bg-[var(--ap-card-strong)] text-[var(--ap-muted)] shrink-0">
                            <ImagePlus className="w-5 h-5" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1 space-y-1">
                          <FileInputTrigger className="inline-flex px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer border border-[var(--ap-border)] bg-[var(--ap-card-strong)] hover:border-[var(--ap-border-strong)] transition-colors">
                            {uploadingMedia === 'cover' ? uploadStatusText || 'Đang tải…' : 'Chọn ảnh bìa'}
                          </FileInputTrigger>
                          <div className="text-[11px] text-[var(--ap-muted)]">
                            Hoặc kéo thả ảnh vào khung này
                          </div>
                        </div>
                      </div>
                    </FileInputDropzone>
                  </FileInput>
                </div>

                {/* Multi-Screenshot Gallery Dropzone */}
                <FileInput
                  accept="image/*"
                  multiple
                  value={[]}
                  onValueChange={(files) => {
                    if (files.length > 0) void handleScreenshotsUpload(files);
                  }}
                >
                  <FileInputDropzone className="rounded-xl p-3.5 border border-[var(--ap-border)] bg-[var(--ap-card)] transition-colors space-y-3 data-[dragging]:border-dashed data-[dragging]:border-[var(--ap-blue)] data-[dragging]:bg-[var(--ap-blue-soft)]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold">Bộ sưu tập ảnh giao diện ({form.screenshot_keys.length}/12)</span>
                        <p className="text-xs text-[var(--ap-muted)] mt-0.5">
                          Kéo thả nhiều ảnh vào đây hoặc bấm nút để chọn cùng lúc.
                        </p>
                      </div>
                      <FileInputTrigger className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer border border-[var(--ap-border)] bg-[var(--ap-card-strong)] hover:border-[var(--ap-border-strong)] transition-colors">
                        <UploadCloud className="w-3.5 h-3.5 text-[var(--ap-blue)]" />
                        <span>
                          {uploadingMedia === 'screenshot' ? uploadStatusText || 'Đang tải…' : 'Thêm nhiều ảnh'}
                        </span>
                      </FileInputTrigger>
                    </div>

                  {form.screenshot_urls.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {form.screenshot_urls.map((url, idx) => (
                        <div
                          key={`${form.screenshot_keys[idx]}-${idx}`}
                          className="relative group rounded-xl overflow-hidden border border-[var(--ap-border)] bg-[var(--ap-card-strong)]"
                        >
                          <img src={url} alt={`Screenshot ${idx + 1}`} className="w-full h-20 object-cover" />
                          <div className="flex items-center justify-between px-1.5 py-1 bg-[var(--ap-card-strong)] border-t border-[var(--ap-border)]">
                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                disabled={idx === 0}
                                aria-label="Đẩy sang trái"
                                onClick={() => moveScreenshot(idx, -1)}
                                className="p-1 rounded hover:bg-[var(--ap-card)] disabled:opacity-35 cursor-pointer"
                              >
                                <ArrowLeft className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === form.screenshot_urls.length - 1}
                                aria-label="Đẩy sang phải"
                                onClick={() => moveScreenshot(idx, 1)}
                                className="p-1 rounded hover:bg-[var(--ap-card)] disabled:opacity-35 cursor-pointer"
                              >
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            </div>
                            <button
                              type="button"
                              aria-label="Xóa ảnh"
                              onClick={() => removeScreenshot(idx)}
                              className="p-1 rounded text-[var(--ap-red)] hover:bg-[var(--ap-red-bg)] cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}
                  </FileInputDropzone>
                </FileInput>
              </div>

              {/* Quick link to manage download files / GitHub releases */}
              {editingId ? (
                <div className="rounded-xl px-3.5 py-2.5 border border-[var(--ap-border)] bg-[var(--ap-bg-alt)] flex flex-wrap items-center justify-between gap-2.5">
                  <div className="text-xs text-[var(--ap-muted)]">
                    <strong className="text-[var(--ap-text)]">Nguồn tải &amp; Phiên bản:</strong>{' '}
                    Tải tệp cài đặt hoặc gắn liên kết GitHub để bật nút <em>Tải miễn phí</em>.
                  </div>
                  <UiButton
                    type="button"
                    variant="soft"
                    size="sm"
                    icon={<Download />}
                    onClick={() => {
                      setModalOpen(false);
                      navigate(`/admin/releases?project=${editingId}&new=1`);
                    }}
                  >
                    Thêm bản phát hành / Liên kết tải
                  </UiButton>
                </div>
              ) : null}

              {/* Switches */}
              <div className="flex flex-wrap items-center gap-6 py-1">
                <UiSwitch
                  checked={form.featured_in_hero}
                  onChange={(v) => setForm((prev) => ({ ...prev, featured_in_hero: v }))}
                  label="Đánh dấu nổi bật"
                />
                <UiSwitch
                  checked={form.is_visible}
                  onChange={(v) => setForm((prev) => ({ ...prev, is_visible: v }))}
                  label="Hiển thị công khai"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">
                  Mô tả chi tiết
                </label>
                <UiTextarea
                  rows={8}
                  value={form.description_md}
                  onValueChange={(val) => setForm((prev) => ({ ...prev, description_md: val }))}
                  placeholder="## Tổng quan..."
                  className="font-mono text-[13px]"
                />
              </div>
            </form>
          </div>

          {/* RIGHT PANE: LIVE PREVIEW */}
          <div
            className={`min-h-0 flex flex-col overflow-hidden ${
              mobilePane === 'preview' ? 'flex' : 'hidden lg:flex'
            }`}
          >
            <ProjectLivePreview
              project={previewProject}
              siteName={overview.siteName}
              platforms={platforms}
              categories={categories}
            />
          </div>
        </div>
      </UiDialog>

      {/* Delete Confirmation AlertDialog */}
      <UiAlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={`Xóa dự án “${deleteTarget?.name ?? ''}”?`}
        description="Hành động này sẽ xóa dự án cùng toàn bộ danh sách phiên bản liên quan và không thể hoàn tác."
        confirmLabel={deleting ? 'Đang xóa…' : 'Xác nhận xóa'}
        confirmDisabled={deleting}
        onConfirm={confirmDelete}
      >
        <UiCheckbox
          checked={deleteWithR2}
          onChange={setDeleteWithR2}
          label="Xóa luôn toàn bộ tệp cài đặt và hình ảnh đã tải lên"
        />
      </UiAlertDialog>
    </div>
  );
}
