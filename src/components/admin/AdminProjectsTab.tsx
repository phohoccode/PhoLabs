import { useCallback, useEffect, useState, type DragEvent, type FormEvent } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  GripVertical,
  ImagePlus,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { UiButton } from '@/components/ui/UiButton';
import { UiInput } from '@/components/ui/UiInput';
import { UiSelect } from '@/components/ui/UiSelect';
import { UiTabs } from '@/components/ui/UiTabs';
import { UiAlertDialog, UiDialog } from '@/components/ui/UiDialog';
import { UiCheckbox, UiSwitch } from '@/components/ui/UiControls';
import { AppIconSvg } from '@/components/AppIconSvg';
import { api, ApiError } from '@/lib/api';
import type { Platform, Project, ProjectLayout, ProjectStatus } from '@/lib/types';
import { platformLabel, projectStatusMeta, slugify } from '@/lib/format';
import { renderSafeMarkdown } from '@/lib/markdown';
import { useToast } from '@/context/ToastContext';
import type { AdminOutletContext } from './AdminLayout';

const PLATFORM_OPTIONS: { value: Platform; label: string }[] = [
  { value: 'ios', label: 'iOS' },
  { value: 'macos', label: 'macOS' },
  { value: 'windows', label: 'Windows' },
  { value: 'android', label: 'Android' },
  { value: 'web', label: 'Web' },
  { value: 'cli', label: 'CLI' },
  { value: 'lib', label: 'Library' },
];

const STATUS_OPTIONS: { value: ProjectStatus; label: string }[] = [
  { value: 'live', label: 'Miễn phí (Live)' },
  { value: 'beta', label: 'Beta' },
  { value: 'plan', label: 'Sắp ra mắt (Plan)' },
  { value: 'draft', label: 'Bản nháp (Draft)' },
  { value: 'archived', label: 'Lưu trữ (Archived)' },
];

const LAYOUT_OPTIONS: { value: ProjectLayout; label: string }[] = [
  { value: 'wide', label: 'Wide (Nổi bật)' },
  { value: 'half', label: 'Half (Chuẩn)' },
  { value: 'compact', label: 'Compact (Gọn)' },
];

interface ProjectFormState {
  name: string;
  slug: string;
  tagline: string;
  description_md: string;
  platform: Platform;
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
  accent_gradient: string;
  is_visible: boolean;
}

const EMPTY_FORM: ProjectFormState = {
  name: '',
  slug: '',
  tagline: '',
  description_md: '',
  platform: 'ios',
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
  accent_gradient: 'linear-gradient(145deg, #0071E3, #2997FF)',
  is_visible: true,
};

export function AdminProjectsTab() {
  const { refreshOverview } = useOutletContext<AdminOutletContext>();
  const { showToast } = useToast();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [form, setForm] = useState<ProjectFormState>(EMPTY_FORM);
  const [mdTab, setMdTab] = useState<'edit' | 'preview'>('edit');
  const [uploadingMedia, setUploadingMedia] = useState<'icon' | 'cover' | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [deleteWithR2, setDeleteWithR2] = useState(true);
  const [deleting, setDeleting] = useState(false);

  const [dragId, setDragId] = useState<number | null>(null);

  const loadProjects = useCallback(async () => {
    try {
      const res = await api.getAdminProjects();
      setProjects(res.projects);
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
    setForm(EMPTY_FORM);
    setMdTab('edit');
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
      accent_gradient: p.accent_gradient,
      is_visible: p.is_visible,
    });
    setMdTab('edit');
    setModalOpen(true);
  };

  const handleMediaUpload = async (file: File | undefined, kind: 'icon' | 'cover') => {
    if (!file) return;
    setUploadingMedia(kind);
    try {
      const slug = form.slug || slugify(form.name) || 'project';
      const uploaded = await api.uploadMedia(file, slug, kind);
      setForm((prev) =>
        kind === 'icon'
          ? { ...prev, icon_key: uploaded.key, icon_url: uploaded.url }
          : { ...prev, cover_key: uploaded.key, cover_url: uploaded.url }
      );
      showToast(`Đã tải ${kind === 'icon' ? 'Icon' : 'Ảnh cover'} lên R2`);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Upload ảnh thất bại.');
    } finally {
      setUploadingMedia(null);
    }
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
          ? `Đã xóa ${deleteTarget.name} & ${res.deletedR2Count} tệp R2`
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
      <div className="rounded-3xl overflow-hidden border border-[var(--ap-border)] bg-[var(--ap-card-strong)]">
        <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ap-border)]">
          <div>
            <h2 className="text-sm font-bold">Danh sách Dự án ({projects.length})</h2>
            <p className="text-xs mt-0.5 text-[var(--ap-muted)]">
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
                  className="px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors"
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
                        <span className="text-sm font-bold">{p.name}</span>
                        <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[var(--ap-card)] text-[var(--ap-muted)]">
                          /{p.slug}
                        </span>
                        <span
                          className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                          style={{ background: st.bg, color: st.color }}
                        >
                          {st.label}
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-[var(--ap-card)] text-[var(--ap-muted)]">
                          {platformLabel(p.platform)}
                        </span>
                        {p.featured_in_hero ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[var(--ap-blue-soft)] text-[var(--ap-blue)]">
                            <Sparkles className="w-3 h-3" />
                            <span>Nổi bật</span>
                          </span>
                        ) : null}
                      </div>
                      <p className="text-xs mt-1 line-clamp-1 text-[var(--ap-muted)]">{p.tagline}</p>
                      <div className="text-[11px] mt-1 tabular text-[var(--ap-muted)]">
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

      {/* Create / Edit Dialog */}
      <UiDialog
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editingId ? 'Chỉnh sửa dự án' : 'Thêm dự án mới'}
        description="Cập nhật thông tin, biểu tượng và ảnh cover — đồng bộ trực tiếp lên Trang chủ."
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4 text-xs">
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
              <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">Slug URL *</label>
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
            <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">Tagline (mô tả ngắn) *</label>
            <textarea
              required
              rows={2}
              value={form.tagline}
              onChange={(e) => setForm((prev) => ({ ...prev, tagline: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl outline-none border border-[var(--ap-border)] bg-[var(--ap-card)] text-[var(--ap-text)] focus:border-[#0071E3]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <UiSelect
              label="Nền tảng"
              value={form.platform}
              onValueChange={(v) => v && setForm((prev) => ({ ...prev, platform: v as Platform }))}
              options={PLATFORM_OPTIONS}
            />
            <UiSelect
              label="Trạng thái"
              value={form.status}
              onValueChange={(v) => v && setForm((prev) => ({ ...prev, status: v as ProjectStatus }))}
              options={STATUS_OPTIONS}
            />
            <UiSelect
              label="Bố cục"
              value={form.layout}
              onValueChange={(v) => v && setForm((prev) => ({ ...prev, layout: v as ProjectLayout }))}
              options={LAYOUT_OPTIONS}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">
                Tags (cách nhau dấu phẩy)
              </label>
              <UiInput
                value={form.tagsText}
                onValueChange={(val) => setForm((prev) => ({ ...prev, tagsText: val }))}
                placeholder="SwiftUI, Offline, Keyboard"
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">Link GitHub Repo</label>
              <UiInput
                value={form.repo_url}
                onValueChange={(val) => setForm((prev) => ({ ...prev, repo_url: val }))}
                placeholder="https://github.com/phohoccode/..."
              />
            </div>
            <div>
              <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">Accent Gradient (CSS)</label>
              <UiInput
                value={form.accent_gradient}
                onValueChange={(val) => setForm((prev) => ({ ...prev, accent_gradient: val }))}
                placeholder="linear-gradient(145deg, #0071E3, #2997FF)"
                inputClassName="font-mono"
              />
            </div>
          </div>

          {/* Media Uploads */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="rounded-2xl p-3.5 border border-[var(--ap-border)] bg-[var(--ap-card)]">
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold">App Icon (R2)</span>
                {form.icon_key ? (
                  <button
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, icon_key: '', icon_url: '' }))}
                    className="text-[11px] cursor-pointer text-[var(--ap-red)]"
                  >
                    Gỡ ảnh
                  </button>
                ) : null}
              </div>
              <div className="flex items-center gap-3">
                {form.icon_url ? (
                  <img src={form.icon_url} alt="icon" className="app-squircle w-12 h-12 object-cover" />
                ) : (
                  <div className="app-squircle w-12 h-12 flex items-center justify-center bg-[var(--ap-card-strong)] text-[var(--ap-muted)]">
                    <ImagePlus className="w-5 h-5" />
                  </div>
                )}
                <label className="px-3.5 py-1.5 rounded-full font-semibold cursor-pointer border border-[var(--ap-border)] bg-[var(--ap-card-strong)]">
                  {uploadingMedia === 'icon' ? 'Đang tải…' : 'Chọn ảnh Icon'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleMediaUpload(e.target.files?.[0], 'icon')}
                  />
                </label>
              </div>
            </div>

            <div className="rounded-2xl p-3.5 border border-[var(--ap-border)] bg-[var(--ap-card)]">
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold">Ảnh Cover 16:9 (R2)</span>
                {form.cover_key ? (
                  <button
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, cover_key: '', cover_url: '' }))}
                    className="text-[11px] cursor-pointer text-[var(--ap-red)]"
                  >
                    Gỡ ảnh
                  </button>
                ) : null}
              </div>
              <div className="flex items-center gap-3">
                {form.cover_url ? (
                  <img src={form.cover_url} alt="cover" className="w-16 h-12 rounded-xl object-cover" />
                ) : (
                  <div className="w-16 h-12 rounded-xl flex items-center justify-center bg-[var(--ap-card-strong)] text-[var(--ap-muted)]">
                    <ImagePlus className="w-5 h-5" />
                  </div>
                )}
                <label className="px-3.5 py-1.5 rounded-full font-semibold cursor-pointer border border-[var(--ap-border)] bg-[var(--ap-card-strong)]">
                  {uploadingMedia === 'cover' ? 'Đang tải…' : 'Chọn ảnh Cover'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleMediaUpload(e.target.files?.[0], 'cover')}
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Switches */}
          <div className="flex flex-wrap items-center gap-6 py-1">
            <UiSwitch
              checked={form.featured_in_hero}
              onChange={(v) => setForm((prev) => ({ ...prev, featured_in_hero: v }))}
              label="Hiện trên Banner nổi bật"
            />
            <UiSwitch
              checked={form.is_visible}
              onChange={(v) => setForm((prev) => ({ ...prev, is_visible: v }))}
              label="Hiển thị công khai"
            />
          </div>

          {/* Markdown Description */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="font-medium text-[var(--ap-muted)]">Mô tả chi tiết (Markdown)</label>
              <UiTabs
                aria-label="Chế độ soạn thảo"
                size="sm"
                value={mdTab}
                onValueChange={setMdTab}
                options={[
                  { value: 'edit', label: 'Soạn thảo' },
                  { value: 'preview', label: 'Xem trước' },
                ]}
              />
            </div>
            {mdTab === 'edit' ? (
              <textarea
                rows={5}
                value={form.description_md}
                onChange={(e) => setForm((prev) => ({ ...prev, description_md: e.target.value }))}
                placeholder="## Tổng quan..."
                className="w-full px-3 py-2 rounded-xl font-mono outline-none border border-[var(--ap-border)] bg-[var(--ap-card)] text-[var(--ap-text)] focus:border-[#0071E3]"
              />
            ) : (
              <div
                className="rounded-xl p-4 min-h-[120px] ap-prose border border-[var(--ap-border)] bg-[var(--ap-card)]"
                dangerouslySetInnerHTML={{
                  __html: renderSafeMarkdown(form.description_md || '_Chưa có nội dung._'),
                }}
              />
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--ap-border)]">
            <UiButton type="button" variant="outline" size="md" onClick={() => setModalOpen(false)}>
              Hủy
            </UiButton>
            <UiButton
              type="submit"
              variant="primary"
              size="md"
              disabled={saving || uploadingMedia !== null}
            >
              {saving ? 'Đang lưu…' : editingId ? 'Lưu thay đổi' : 'Tạo dự án'}
            </UiButton>
          </div>
        </form>
      </UiDialog>

      {/* Delete Confirmation AlertDialog */}
      <UiAlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={`Xóa dự án “${deleteTarget?.name ?? ''}”?`}
        description="Hành động này sẽ xóa dự án cùng toàn bộ bản ghi release trong D1 và không thể hoàn tác."
        confirmLabel={deleting ? 'Đang xóa…' : 'Xác nhận xóa'}
        confirmDisabled={deleting}
        onConfirm={confirmDelete}
      >
        <UiCheckbox
          checked={deleteWithR2}
          onChange={setDeleteWithR2}
          label="Xóa luôn toàn bộ file release & ảnh trên Cloudflare R2"
        />
      </UiAlertDialog>
    </div>
  );
}
