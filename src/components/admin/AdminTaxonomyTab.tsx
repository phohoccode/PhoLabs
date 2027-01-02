import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Home,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { UiButton } from '@/components/ui/UiButton';
import { UiInput } from '@/components/ui/UiInput';
import { UiTextarea } from '@/components/ui/UiTextarea';
import { UiTabs, type UiTabOption } from '@/components/ui/UiTabs';
import { UiAlertDialog, UiDialog } from '@/components/ui/UiDialog';
import { UiSwitch } from '@/components/ui/UiControls';
import { api, ApiError } from '@/lib/api';
import { slugify } from '@/lib/format';
import { getTaxonomyIcon, TAXONOMY_ICON_CHOICES } from '@/lib/taxonomyIcons';
import type { CategoryItem, PlatformItem } from '@/lib/types';
import { useToast } from '@/context/ToastContext';

type TaxonomyTabKey = 'categories' | 'platforms';

const TAXONOMY_TABS: readonly UiTabOption<TaxonomyTabKey>[] = [
  { value: 'categories', label: 'Thể loại ứng dụng' },
  { value: 'platforms', label: 'Thiết bị & Nền tảng' },
];

interface PlatformFormState {
  name: string;
  slug: string;
  short_label: string;
  icon: string;
  is_visible: boolean;
}

interface CategoryFormState {
  name: string;
  slug: string;
  description: string;
  icon: string;
  is_visible: boolean;
  show_on_home: boolean;
}

const EMPTY_PLATFORM_FORM: PlatformFormState = {
  name: '',
  slug: '',
  short_label: '',
  icon: 'smartphone',
  is_visible: true,
};

const EMPTY_CATEGORY_FORM: CategoryFormState = {
  name: '',
  slug: '',
  description: '',
  icon: 'wrench',
  is_visible: true,
  show_on_home: true,
};

function IconPickerGrid({
  value,
  onChange,
}: {
  value: string;
  onChange: (next: string) => void;
}) {
  return (
    <div>
      <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">Biểu tượng hiển thị</label>
      <div className="grid grid-cols-5 sm:grid-cols-7 gap-1.5 p-2 rounded-xl border border-[var(--ap-border)] bg-[var(--ap-card)] max-h-44 overflow-y-auto">
        {TAXONOMY_ICON_CHOICES.map((choice) => {
          const Icon = choice.icon;
          const active = value === choice.id;
          return (
            <button
              key={choice.id}
              type="button"
              title={choice.label}
              aria-label={choice.label}
              aria-pressed={active}
              onClick={() => onChange(choice.id)}
              className={`h-9 rounded-lg flex items-center justify-center cursor-pointer transition-all border ${
                active
                  ? 'border-[#0071E3] bg-[var(--ap-blue-soft)] text-[var(--ap-blue)] dark:border-[#2997FF]'
                  : 'border-transparent text-[var(--ap-muted)] hover:bg-[var(--ap-card-strong)] hover:text-[var(--ap-text)]'
              }`}
            >
              <Icon className="w-4 h-4" />
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function AdminTaxonomyTab() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<TaxonomyTabKey>('categories');
  const [platforms, setPlatforms] = useState<PlatformItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Platform modal state
  const [platModalOpen, setPlatModalOpen] = useState(false);
  const [editingPlatId, setEditingPlatId] = useState<number | null>(null);
  const [platSlugTouched, setPlatSlugTouched] = useState(false);
  const [platForm, setPlatForm] = useState<PlatformFormState>(EMPTY_PLATFORM_FORM);
  const [savingPlat, setSavingPlat] = useState(false);

  // Category modal state
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCatId, setEditingCatId] = useState<number | null>(null);
  const [catSlugTouched, setCatSlugTouched] = useState(false);
  const [catForm, setCatForm] = useState<CategoryFormState>(EMPTY_CATEGORY_FORM);
  const [savingCat, setSavingCat] = useState(false);

  // Delete confirmation state
  const [deleteTarget, setDeleteTarget] = useState<
    | { kind: 'platform'; item: PlatformItem }
    | { kind: 'category'; item: CategoryItem }
    | null
  >(null);
  const [deleting, setDeleting] = useState(false);

  const loadTaxonomy = useCallback(async () => {
    try {
      const data = await api.getAdminTaxonomy();
      setPlatforms(data.platforms);
      setCategories(data.categories);
    } catch {
      showToast('Không thể tải danh sách nền tảng và thể loại.');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadTaxonomy();
  }, [loadTaxonomy]);

  // Platform handlers
  const openCreatePlatform = () => {
    setEditingPlatId(null);
    setPlatSlugTouched(false);
    setPlatForm(EMPTY_PLATFORM_FORM);
    setPlatModalOpen(true);
  };

  const openEditPlatform = (item: PlatformItem) => {
    setEditingPlatId(item.id);
    setPlatSlugTouched(true);
    setPlatForm({
      name: item.name,
      slug: item.slug,
      short_label: item.short_label,
      icon: item.icon || 'smartphone',
      is_visible: item.is_visible,
    });
    setPlatModalOpen(true);
  };

  const handleSavePlatform = async (e: FormEvent) => {
    e.preventDefault();
    setSavingPlat(true);
    try {
      const payload = {
        name: platForm.name.trim(),
        slug: platForm.slug.trim().toLowerCase(),
        short_label: platForm.short_label.trim() || platForm.name.trim(),
        icon: platForm.icon,
        is_visible: platForm.is_visible,
      };
      if (editingPlatId) {
        await api.updatePlatform(editingPlatId, payload);
        showToast(`Đã cập nhật nền tảng ${payload.name}`);
      } else {
        await api.createPlatform(payload);
        showToast(`Đã thêm nền tảng ${payload.name}`);
      }
      setPlatModalOpen(false);
      await loadTaxonomy();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Không thể lưu nền tảng.');
    } finally {
      setSavingPlat(false);
    }
  };

  const togglePlatformVisible = async (item: PlatformItem) => {
    try {
      await api.updatePlatform(item.id, { is_visible: !item.is_visible });
      showToast(item.is_visible ? `Đã ẩn ${item.name}` : `Đã hiện ${item.name}`);
      await loadTaxonomy();
    } catch {
      showToast('Không thể đổi trạng thái hiển thị.');
    }
  };

  const movePlatform = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= platforms.length) return;
    const next = [...platforms];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setPlatforms(next);
    try {
      await api.reorderPlatforms(next.map((p) => p.id));
      showToast('Đã lưu thứ tự nền tảng');
    } catch {
      showToast('Lưu thứ tự thất bại.');
      await loadTaxonomy();
    }
  };

  // Category handlers
  const openCreateCategory = () => {
    setEditingCatId(null);
    setCatSlugTouched(false);
    setCatForm(EMPTY_CATEGORY_FORM);
    setCatModalOpen(true);
  };

  const openEditCategory = (item: CategoryItem) => {
    setEditingCatId(item.id);
    setCatSlugTouched(true);
    setCatForm({
      name: item.name,
      slug: item.slug,
      description: item.description || '',
      icon: item.icon || 'wrench',
      is_visible: item.is_visible,
      show_on_home: item.show_on_home,
    });
    setCatModalOpen(true);
  };

  const handleSaveCategory = async (e: FormEvent) => {
    e.preventDefault();
    setSavingCat(true);
    try {
      const payload = {
        name: catForm.name.trim(),
        slug: catForm.slug.trim().toLowerCase(),
        description: catForm.description.trim(),
        icon: catForm.icon,
        is_visible: catForm.is_visible,
        show_on_home: catForm.show_on_home,
      };
      if (editingCatId) {
        await api.updateCategory(editingCatId, payload);
        showToast(`Đã cập nhật thể loại ${payload.name}`);
      } else {
        await api.createCategory(payload);
        showToast(`Đã thêm thể loại ${payload.name}`);
      }
      setCatModalOpen(false);
      await loadTaxonomy();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Không thể lưu thể loại.');
    } finally {
      setSavingCat(false);
    }
  };

  const toggleCategoryVisible = async (item: CategoryItem) => {
    try {
      await api.updateCategory(item.id, { is_visible: !item.is_visible });
      showToast(item.is_visible ? `Đã ẩn ${item.name}` : `Đã hiện ${item.name}`);
      await loadTaxonomy();
    } catch {
      showToast('Không thể đổi trạng thái hiển thị.');
    }
  };

  const toggleCategoryHome = async (item: CategoryItem) => {
    try {
      await api.updateCategory(item.id, { show_on_home: !item.show_on_home });
      showToast(
        item.show_on_home
          ? `Đã bỏ kệ Trang chủ của ${item.name}`
          : `Đã bật kệ Trang chủ cho ${item.name}`
      );
      await loadTaxonomy();
    } catch {
      showToast('Không thể cập nhật trạng thái Trang chủ.');
    }
  };

  const moveCategory = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= categories.length) return;
    const next = [...categories];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setCategories(next);
    try {
      await api.reorderCategories(next.map((c) => c.id));
      showToast('Đã lưu thứ tự thể loại');
    } catch {
      showToast('Lưu thứ tự thất bại.');
      await loadTaxonomy();
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.kind === 'platform') {
        await api.deletePlatform(deleteTarget.item.id);
        showToast(`Đã xóa nền tảng ${deleteTarget.item.name}`);
      } else {
        await api.deleteCategory(deleteTarget.item.id);
        showToast(`Đã xóa thể loại ${deleteTarget.item.name}`);
      }
      setDeleteTarget(null);
      await loadTaxonomy();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Xóa thất bại.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <UiTabs
          aria-label="Chọn nhóm danh mục"
          value={activeTab}
          onValueChange={setActiveTab}
          options={TAXONOMY_TABS}
        />

        {activeTab === 'categories' ? (
          <UiButton variant="primary" size="md" icon={<Plus />} onClick={openCreateCategory}>
            Thêm thể loại
          </UiButton>
        ) : (
          <UiButton variant="primary" size="md" icon={<Plus />} onClick={openCreatePlatform}>
            Thêm nền tảng
          </UiButton>
        )}
      </div>

      {activeTab === 'categories' ? (
        <div className="rounded-xl overflow-hidden border border-[var(--ap-border)] bg-[var(--ap-bg)]">
          <div className="px-4 py-3.5 border-b border-[var(--ap-border)]">
            <h2 className="text-base font-bold">Thể loại ứng dụng ({categories.length})</h2>
            <p className="text-[13px] mt-0.5 text-[var(--ap-muted)]">
              Phân loại ứng dụng theo nhóm như App Store / CH Play và bật hiển thị thành kệ trên Trang chủ.
            </p>
          </div>

          {loading ? (
            <div className="p-8 text-center text-xs text-[var(--ap-muted)]">Đang tải danh sách thể loại…</div>
          ) : categories.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--ap-muted)]">
              Chưa có thể loại nào. Bấm <strong>Thêm thể loại</strong> để bắt đầu.
            </div>
          ) : (
            <div className="divide-y divide-[var(--ap-border)]">
              {categories.map((cat, idx) => {
                const Icon = getTaxonomyIcon(cat.icon);
                const count = cat.project_count ?? 0;
                return (
                  <div
                    key={cat.id}
                    className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
                    style={{ opacity: cat.is_visible ? 1 : 0.6 }}
                  >
                    <div className="flex items-start sm:items-center gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-[var(--ap-blue-soft)] text-[var(--ap-blue)] flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[15px] font-bold [overflow-wrap:anywhere]">{cat.name}</span>
                          <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-[var(--ap-card)] text-[var(--ap-muted)]">
                            {cat.slug}
                          </span>
                          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[var(--ap-card)] text-[var(--ap-muted)] tabular">
                            {count} ứng dụng
                          </span>
                          {cat.show_on_home ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-[var(--ap-green-bg)] text-[var(--ap-green)]">
                              <Home className="w-3 h-3" />
                              <span>Kệ Trang chủ</span>
                            </span>
                          ) : null}
                        </div>
                        {cat.description ? (
                          <p className="text-[13px] text-[var(--ap-muted)] mt-0.5 [overflow-wrap:anywhere]">
                            {cat.description}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                      <UiButton
                        variant="outline"
                        size="sm"
                        disabled={idx === 0}
                        aria-label="Đẩy lên"
                        className="w-8 !px-0"
                        icon={<ArrowUp />}
                        onClick={() => moveCategory(idx, -1)}
                      />
                      <UiButton
                        variant="outline"
                        size="sm"
                        disabled={idx === categories.length - 1}
                        aria-label="Đẩy xuống"
                        className="w-8 !px-0"
                        icon={<ArrowDown />}
                        onClick={() => moveCategory(idx, 1)}
                      />
                      <UiButton
                        variant="outline"
                        size="sm"
                        aria-label={cat.show_on_home ? 'Tắt kệ Trang chủ' : 'Bật kệ Trang chủ'}
                        title={cat.show_on_home ? 'Đang hiện kệ trên Trang chủ' : 'Bật kệ trên Trang chủ'}
                        className={`w-8 !px-0 ${cat.show_on_home ? '!text-[var(--ap-blue)]' : ''}`}
                        icon={<Home />}
                        onClick={() => toggleCategoryHome(cat)}
                      />
                      <UiButton
                        variant="outline"
                        size="sm"
                        aria-label={cat.is_visible ? 'Ẩn thể loại' : 'Hiện thể loại'}
                        className="w-8 !px-0"
                        icon={cat.is_visible ? <Eye /> : <EyeOff />}
                        onClick={() => toggleCategoryVisible(cat)}
                      />
                      <UiButton
                        variant="soft"
                        size="sm"
                        icon={<Pencil />}
                        onClick={() => openEditCategory(cat)}
                      >
                        Sửa
                      </UiButton>
                      <UiButton
                        variant="danger"
                        size="sm"
                        aria-label={`Xóa thể loại ${cat.name}`}
                        className="w-8 !px-0"
                        icon={<Trash2 />}
                        onClick={() => setDeleteTarget({ kind: 'category', item: cat })}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-xl overflow-hidden border border-[var(--ap-border)] bg-[var(--ap-bg)]">
          <div className="px-4 py-3.5 border-b border-[var(--ap-border)]">
            <h2 className="text-base font-bold">Thiết bị &amp; Nền tảng ({platforms.length})</h2>
            <p className="text-[13px] mt-0.5 text-[var(--ap-muted)]">
              Quản lý động danh sách nền tảng hiển thị ở thanh điều hướng Trang chủ và biểu mẫu tạo ứng dụng.
            </p>
          </div>

          {loading ? (
            <div className="p-8 text-center text-xs text-[var(--ap-muted)]">Đang tải danh sách nền tảng…</div>
          ) : platforms.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--ap-muted)]">
              Chưa có nền tảng nào. Bấm <strong>Thêm nền tảng</strong> để tạo mới.
            </div>
          ) : (
            <div className="divide-y divide-[var(--ap-border)]">
              {platforms.map((plat, idx) => {
                const Icon = getTaxonomyIcon(plat.icon);
                const count = plat.project_count ?? 0;
                return (
                  <div
                    key={plat.id}
                    className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
                    style={{ opacity: plat.is_visible ? 1 : 0.6 }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-[var(--ap-card)] text-[var(--ap-text)] flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[15px] font-bold [overflow-wrap:anywhere]">{plat.name}</span>
                          <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-[var(--ap-card)] text-[var(--ap-muted)]">
                            {plat.slug}
                          </span>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-[var(--ap-blue-soft)] text-[var(--ap-blue)] font-semibold">
                            Nhãn ngắn: {plat.short_label}
                          </span>
                          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[var(--ap-card)] text-[var(--ap-muted)] tabular">
                            {count} ứng dụng
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                      <UiButton
                        variant="outline"
                        size="sm"
                        disabled={idx === 0}
                        aria-label="Đẩy lên"
                        className="w-8 !px-0"
                        icon={<ArrowUp />}
                        onClick={() => movePlatform(idx, -1)}
                      />
                      <UiButton
                        variant="outline"
                        size="sm"
                        disabled={idx === platforms.length - 1}
                        aria-label="Đẩy xuống"
                        className="w-8 !px-0"
                        icon={<ArrowDown />}
                        onClick={() => movePlatform(idx, 1)}
                      />
                      <UiButton
                        variant="outline"
                        size="sm"
                        aria-label={plat.is_visible ? 'Ẩn nền tảng' : 'Hiện nền tảng'}
                        className="w-8 !px-0"
                        icon={plat.is_visible ? <Eye /> : <EyeOff />}
                        onClick={() => togglePlatformVisible(plat)}
                      />
                      <UiButton
                        variant="soft"
                        size="sm"
                        icon={<Pencil />}
                        onClick={() => openEditPlatform(plat)}
                      >
                        Sửa
                      </UiButton>
                      <UiButton
                        variant="danger"
                        size="sm"
                        aria-label={`Xóa nền tảng ${plat.name}`}
                        className="w-8 !px-0"
                        icon={<Trash2 />}
                        onClick={() => setDeleteTarget({ kind: 'platform', item: plat })}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Platform Create / Edit Dialog */}
      <UiDialog
        open={platModalOpen}
        onOpenChange={setPlatModalOpen}
        title={editingPlatId ? `Sửa nền tảng: ${platForm.name}` : 'Thêm thiết bị / nền tảng mới'}
        description="Nền tảng sẽ hiển thị tự động trong sidebar Trang chủ và danh sách chọn khi đăng ứng dụng."
      >
        <form onSubmit={handleSavePlatform} className="space-y-4 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">Tên hiển thị *</label>
              <UiInput
                required
                value={platForm.name}
                onValueChange={(val) =>
                  setPlatForm((prev) => ({
                    ...prev,
                    name: val,
                    slug: platSlugTouched ? prev.slug : slugify(val),
                    short_label: prev.short_label || val,
                  }))
                }
                placeholder="VD: iPadOS, Linux, Chrome Extension"
              />
            </div>
            <div>
              <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">Mã đường dẫn (slug) *</label>
              <UiInput
                required
                value={platForm.slug}
                onValueChange={(val) => {
                  setPlatSlugTouched(true);
                  setPlatForm((prev) => ({ ...prev, slug: val.toLowerCase() }));
                }}
                placeholder="ipados"
                inputClassName="font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">
              Nhãn ngắn trên thẻ ứng dụng &amp; thanh di động *
            </label>
            <UiInput
              required
              value={platForm.short_label}
              onValueChange={(val) => setPlatForm((prev) => ({ ...prev, short_label: val }))}
              placeholder="VD: iPadOS, Linux, Web"
            />
          </div>

          <IconPickerGrid
            value={platForm.icon}
            onChange={(icon) => setPlatForm((prev) => ({ ...prev, icon }))}
          />

          <div className="pt-1">
            <UiSwitch
              checked={platForm.is_visible}
              onChange={(v) => setPlatForm((prev) => ({ ...prev, is_visible: v }))}
              label="Hiển thị trên Trang chủ"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--ap-border)]">
            <UiButton type="button" variant="outline" size="md" onClick={() => setPlatModalOpen(false)}>
              Hủy
            </UiButton>
            <UiButton type="submit" variant="primary" size="md" disabled={savingPlat}>
              {savingPlat ? 'Đang lưu…' : editingPlatId ? 'Lưu thay đổi' : 'Thêm nền tảng'}
            </UiButton>
          </div>
        </form>
      </UiDialog>

      {/* Category Create / Edit Dialog */}
      <UiDialog
        open={catModalOpen}
        onOpenChange={setCatModalOpen}
        title={editingCatId ? `Sửa thể loại: ${catForm.name}` : 'Thêm thể loại ứng dụng mới'}
        description="Thể loại giúp người dùng lọc nhanh và hiển thị thành các kệ nổi bật trên Trang chủ."
      >
        <form onSubmit={handleSaveCategory} className="space-y-4 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">Tên thể loại *</label>
              <UiInput
                required
                value={catForm.name}
                onValueChange={(val) =>
                  setCatForm((prev) => ({
                    ...prev,
                    name: val,
                    slug: catSlugTouched ? prev.slug : slugify(val),
                  }))
                }
                placeholder="VD: Ảnh & Video, Tiện ích, Học tập"
              />
            </div>
            <div>
              <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">Mã đường dẫn (slug) *</label>
              <UiInput
                required
                value={catForm.slug}
                onValueChange={(val) => {
                  setCatSlugTouched(true);
                  setCatForm((prev) => ({ ...prev, slug: val.toLowerCase() }));
                }}
                placeholder="photo-video"
                inputClassName="font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">Mô tả ngắn</label>
            <UiTextarea
              rows={2}
              value={catForm.description}
              onValueChange={(val) => setCatForm((prev) => ({ ...prev, description: val }))}
              placeholder="Dòng mô tả ngắn hiển thị dưới tiêu đề kệ thể loại…"
            />
          </div>

          <IconPickerGrid
            value={catForm.icon}
            onChange={(icon) => setCatForm((prev) => ({ ...prev, icon }))}
          />

          <div className="flex flex-wrap items-center gap-6 pt-1">
            <UiSwitch
              checked={catForm.is_visible}
              onChange={(v) => setCatForm((prev) => ({ ...prev, is_visible: v }))}
              label="Hiển thị công khai"
            />
            <UiSwitch
              checked={catForm.show_on_home}
              onChange={(v) => setCatForm((prev) => ({ ...prev, show_on_home: v }))}
              label="Hiển thị thành kệ trên Trang chủ"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--ap-border)]">
            <UiButton type="button" variant="outline" size="md" onClick={() => setCatModalOpen(false)}>
              Hủy
            </UiButton>
            <UiButton type="submit" variant="primary" size="md" disabled={savingCat}>
              {savingCat ? 'Đang lưu…' : editingCatId ? 'Lưu thay đổi' : 'Thêm thể loại'}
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
        title={
          deleteTarget
            ? `Xóa ${deleteTarget.kind === 'platform' ? 'nền tảng' : 'thể loại'} “${deleteTarget.item.name}”?`
            : ''
        }
        description={
          deleteTarget && (deleteTarget.item.project_count ?? 0) > 0
            ? `Đang có ${deleteTarget.item.project_count} ứng dụng gắn mục này. Vui lòng chuyển các ứng dụng sang mục khác trước khi xóa.`
            : 'Hành động này không thể hoàn tác.'
        }
        confirmLabel={deleting ? 'Đang xóa…' : 'Xác nhận xóa'}
        confirmDisabled={deleting || (deleteTarget ? (deleteTarget.item.project_count ?? 0) > 0 : false)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
