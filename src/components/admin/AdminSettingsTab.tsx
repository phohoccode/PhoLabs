import { useEffect, useState, type FormEvent } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Save } from 'lucide-react';
import { UiButton } from '@/components/ui/UiButton';
import { UiInput } from '@/components/ui/UiInput';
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
      className="rounded-3xl p-6 sm:p-8 space-y-5 text-xs border border-[var(--ap-border)] bg-[var(--ap-card-strong)]"
    >
      <div>
        <h2 className="text-base font-bold">Cài đặt Trang chủ</h2>
        <p className="mt-1 text-[var(--ap-muted)]">
          Mọi thay đổi lưu vào Cloudflare D1 và áp dụng ngay ngoài Trang chủ không cần deploy lại.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">
            Tên Website / Thương hiệu *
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
        <textarea
          rows={3}
          value={settings.hero_subtitle}
          onChange={(e) => setSettings({ ...settings, hero_subtitle: e.target.value })}
          className="w-full px-3 py-2 rounded-xl outline-none border border-[var(--ap-border)] bg-[var(--ap-card)] text-[var(--ap-text)] focus:border-[#0071E3]"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">Link GitHub</label>
          <UiInput
            value={settings.github_url}
            onValueChange={(v) => setSettings({ ...settings, github_url: v })}
            placeholder="https://github.com/phohoccode"
          />
        </div>
        <div>
          <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">
            Domain R2 công khai (tùy chọn)
          </label>
          <UiInput
            value={settings.r2_public_domain}
            onValueChange={(v) => setSettings({ ...settings, r2_public_domain: v })}
            placeholder="dl.phodev.xyz"
            inputClassName="font-mono"
          />
        </div>
      </div>

      <div>
        <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">Nội dung Footer</label>
        <UiInput
          value={settings.footer_text}
          onValueChange={(v) => setSettings({ ...settings, footer_text: v })}
        />
      </div>

      <div className="flex justify-end pt-3 border-t border-[var(--ap-border)]">
        <UiButton type="submit" variant="primary" size="md" icon={<Save />} disabled={saving}>
          {saving ? 'Đang lưu…' : 'Lưu cài đặt'}
        </UiButton>
      </div>
    </form>
  );
}
