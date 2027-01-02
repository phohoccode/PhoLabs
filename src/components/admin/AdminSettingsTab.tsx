import { useEffect, useState, type FormEvent } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Save } from 'lucide-react';
import { UiButton } from '@/components/ui/UiButton';
import { UiInput } from '@/components/ui/UiInput';
import { UiTextarea } from '@/components/ui/UiTextarea';
import { UiSwitch } from '@/components/ui/UiControls';
import { api, ApiError } from '@/lib/api';
import type { SiteSettings } from '@/lib/types';
import { useToast } from '@/context/ToastContext';
import type { AdminOutletContext } from './AdminLayout';

export function AdminSettingsTab() {
  const { refreshOverview } = useOutletContext<AdminOutletContext>();
  const { showToast } = useToast();
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .getSettings()
      .then((res) => setSettings(res.settings))
      .catch(() => showToast('Không thể tải cài đặt trang chủ.'));
  }, [showToast]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      const res = await api.updateSettings(settings);
      setSettings(res.settings);
      showToast('Đã lưu cài đặt', 'Trang chủ đã cập nhật ngay lập tức.');
      await refreshOverview();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Lưu cài đặt thất bại.');
    } finally {
      setSaving(false);
    }
  };

  if (!settings) {
    return <div className="p-8 text-center text-xs text-[var(--ap-muted)]">Đang tải cài đặt…</div>;
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl p-4 sm:p-6 space-y-5 text-sm border border-[var(--ap-border)] bg-[var(--ap-bg)]"
    >
      <div>
        <h2 className="text-lg font-bold">Cài đặt Trang chủ</h2>
        <p className="mt-1 text-[var(--ap-muted)]">
          Mọi thay đổi được lưu trực tiếp và áp dụng ngay ngoài Trang chủ.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">
            Tên trang web / Thương hiệu *
          </label>
          <UiInput
            required
            value={settings.site_name}
            onValueChange={(v) => setSettings({ ...settings, site_name: v })}
          />
        </div>
        <div>
          <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">Nhãn đầu trang</label>
          <UiInput
            value={settings.hero_badge}
            onValueChange={(v) => setSettings({ ...settings, hero_badge: v })}
          />
        </div>
      </div>

      <div>
        <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">Tiêu đề chính *</label>
        <UiInput
          required
          value={settings.hero_title}
          onValueChange={(v) => setSettings({ ...settings, hero_title: v })}
        />
      </div>

      <div>
        <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">Mô tả ngắn</label>
        <UiTextarea
          rows={3}
          value={settings.hero_subtitle}
          onValueChange={(v) => setSettings({ ...settings, hero_subtitle: v })}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">Liên kết GitHub</label>
          <UiInput
            value={settings.github_url}
            onValueChange={(v) => setSettings({ ...settings, github_url: v })}
            placeholder="https://github.com/phohoccode"
          />
        </div>
        <div>
          <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">
            Tên miền tải tệp riêng (tùy chọn)
          </label>
          <UiInput
            value={settings.r2_public_domain}
            onValueChange={(v) => setSettings({ ...settings, r2_public_domain: v })}
            placeholder="dl.pholabs.vn"
            inputClassName="font-mono"
          />
        </div>
      </div>

      <div>
        <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">Nội dung chân trang</label>
        <UiInput
          value={settings.footer_text}
          onValueChange={(v) => setSettings({ ...settings, footer_text: v })}
        />
      </div>

      {/* Homepage Layout Customization */}
      <div className="pt-4 border-t border-[var(--ap-border)] space-y-3.5">
        <div>
          <h3 className="text-base font-bold">Tùy biến bố cục Trang chủ</h3>
          <p className="text-[13px] text-[var(--ap-muted)] mt-0.5">
            Bật hoặc tắt các khu vực hiển thị trên Trang chủ và thanh điều hướng.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="rounded-xl p-3.5 border border-[var(--ap-border)] bg-[var(--ap-card)]">
            <UiSwitch
              checked={settings.home_show_hero !== '0'}
              onChange={(checked) =>
                setSettings({ ...settings, home_show_hero: checked ? '1' : '0' })
              }
              label="Hiển thị Banner Ứng dụng nổi bật"
            />
            <p className="text-xs text-[var(--ap-muted)] mt-1.5 pl-12">
              Slider các ứng dụng được đánh dấu Nổi bật ở đầu Trang chủ (Khám phá).
            </p>
          </div>

          <div className="rounded-xl p-3.5 border border-[var(--ap-border)] bg-[var(--ap-card)]">
            <UiSwitch
              checked={settings.home_show_categories !== '0'}
              onChange={(checked) =>
                setSettings({ ...settings, home_show_categories: checked ? '1' : '0' })
              }
              label="Hiển thị bộ lọc & kệ Thể loại"
            />
            <p className="text-xs text-[var(--ap-muted)] mt-1.5 pl-12">
              Hiện thanh lọc thể loại và các nhóm ứng dụng theo thể loại trên Trang chủ.
            </p>
          </div>

          <div className="rounded-xl p-3.5 border border-[var(--ap-border)] bg-[var(--ap-card)]">
            <UiSwitch
              checked={settings.home_show_top_downloads !== '0'}
              onChange={(checked) =>
                setSettings({ ...settings, home_show_top_downloads: checked ? '1' : '0' })
              }
              label="Hiển thị mục Tải nhiều nhất"
            />
            <p className="text-xs text-[var(--ap-muted)] mt-1.5 pl-12">
              Bảng xếp hạng các ứng dụng có lượt tải cao nhất.
            </p>
          </div>

          <div className="rounded-xl p-3.5 border border-[var(--ap-border)] bg-[var(--ap-card)]">
            <UiSwitch
              checked={settings.home_show_top_rated !== '0'}
              onChange={(checked) =>
                setSettings({ ...settings, home_show_top_rated: checked ? '1' : '0' })
              }
              label="Hiển thị mục Đánh giá cao nhất"
            />
            <p className="text-xs text-[var(--ap-muted)] mt-1.5 pl-12">
              Bảng xếp hạng theo điểm đánh giá trung bình từ người dùng.
            </p>
          </div>

          <div className="rounded-xl p-3.5 border border-[var(--ap-border)] bg-[var(--ap-card)]">
            <UiSwitch
              checked={settings.sidebar_hide_empty_platforms === '1'}
              onChange={(checked) =>
                setSettings({ ...settings, sidebar_hide_empty_platforms: checked ? '1' : '0' })
              }
              label="Ẩn nền tảng chưa có ứng dụng"
            />
            <p className="text-xs text-[var(--ap-muted)] mt-1.5 pl-12">
              Chỉ hiển thị các thiết bị / nền tảng đang có ít nhất 1 ứng dụng công khai.
            </p>
          </div>
        </div>
      </div>

      <div className="flex justify-end pt-3 border-t border-[var(--ap-border)]">
        <UiButton type="submit" variant="primary" size="md" icon={<Save />} disabled={saving}>
          {saving ? 'Đang lưu…' : 'Lưu cài đặt'}
        </UiButton>
      </div>
    </form>
  );
}
