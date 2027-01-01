import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  Eye,
  EyeOff,
  Layers,
  Lock,
  Moon,
  Star,
  Sun,
  User,
} from 'lucide-react';
import { UiButton } from '@/components/ui/UiButton';
import { UiInput } from '@/components/ui/UiInput';
import { PhoLabsLogo } from '@/components/PhoLabsLogo';
import { api, ApiError } from '@/lib/api';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';

const HIGHLIGHTS = [
  {
    icon: Layers,
    title: 'Quản lý kho ứng dụng tập trung',
    desc: 'Cập nhật nội dung, hình ảnh giao diện và sắp xếp vị trí hiển thị tức thì.',
  },
  {
    icon: BarChart3,
    title: 'Theo dõi lượt tải theo từng ứng dụng',
    desc: 'Nắm bắt nhanh xu hướng sử dụng và hiệu quả từng phiên bản phát hành.',
  },
  {
    icon: Star,
    title: 'Quản lý người dùng & đánh giá',
    desc: 'Xem phản hồi thực tế, lọc điểm sao và giữ cộng đồng trong sạch.',
  },
];

export function AdminLoginPage() {
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const [siteName, setSiteName] = useState('PhoLabs');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([api.me().catch(() => ({ authenticated: false })), api.getSite().catch(() => null)])
      .then(([me, site]) => {
        if (!active) return;
        if (site?.settings.site_name) {
          setSiteName(site.settings.site_name);
          document.title = `Đăng nhập quản trị — ${site.settings.site_name}`;
        }
        if (me.authenticated) {
          navigate('/admin', { replace: true });
        }
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [navigate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.login(username.trim(), password);
      showToast('Đăng nhập thành công', `Chào mừng trở lại bảng quản trị ${siteName}.`);
      navigate('/admin', { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Không thể kết nối máy chủ. Vui lòng thử lại.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[var(--ap-bg)] text-[var(--ap-text)]">
      {/* LEFT VISUAL BACKGROUND PANEL */}
      <div
        className="hidden lg:flex lg:col-span-6 relative overflow-hidden flex-col justify-between p-10 xl:p-14 text-white"
        style={{
          background:
            'linear-gradient(145deg, #041533 0%, #083D8A 46%, #0071E3 82%, #38BDF8 100%)',
        }}
      >
        {/* Subtle decorative light orbs & geometric grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.45) 1px, transparent 0)',
            backgroundSize: '28px 28px',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full blur-3xl opacity-35"
          style={{ background: '#60A5FA' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -left-20 w-96 h-96 rounded-full blur-3xl opacity-30"
          style={{ background: '#0284C7' }}
        />

        {/* Brand header */}
        <div className="relative z-10 flex items-center gap-3">
          <PhoLabsLogo className="w-10 h-10 rounded-xl shadow-lg ring-1 ring-white/25" />
          <div>
            <div className="font-display text-lg font-bold tight leading-none">{siteName}</div>
            <div className="text-xs text-white/70 mt-0.5">Bảng điều khiển quản trị</div>
          </div>
        </div>

        {/* Center showcase copy */}
        <div className="relative z-10 max-w-md space-y-7 my-auto py-8 animate-page-in">
          <div className="space-y-3">
            <h2 className="text-3xl xl:text-4xl font-bold tight leading-tight">
              Điều hành kho ứng dụng của bạn một cách tinh gọn.
            </h2>
            <p className="text-[15px] leading-relaxed text-white/80">
              Cập nhật phiên bản mới, quản lý hình ảnh sản phẩm, theo dõi lượt tải và lắng nghe đánh giá từ người dùng trên cùng một không gian.
            </p>
          </div>

          <div className="space-y-4">
            {HIGHLIGHTS.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex items-start gap-3.5">
                <span className="w-9 h-9 rounded-xl bg-white/12 border border-white/15 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4.5 h-4.5 text-white" />
                </span>
                <div>
                  <div className="text-sm font-bold text-white">{title}</div>
                  <div className="text-xs text-white/75 leading-relaxed mt-0.5">{desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom footer */}
        <div className="relative z-10 text-xs text-white/65">
          © 2027 {siteName} • Không gian quản trị nội bộ
        </div>
      </div>

      {/* RIGHT LOGIN FORM PANEL */}
      <div className="lg:col-span-6 flex flex-col justify-between p-6 sm:p-10">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3">
          <a href="/" className="flex lg:hidden items-center gap-2.5">
            <PhoLabsLogo className="w-8 h-8 rounded-lg" />
            <span className="font-display text-base font-bold tight">{siteName}</span>
          </a>

          <a
            href="/"
            className="hidden lg:inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--ap-muted)] hover:text-[var(--ap-text)] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Trang chủ</span>
          </a>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
            className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer border border-[var(--ap-border)] bg-[var(--ap-card)] text-[var(--ap-text)] hover:border-[var(--ap-border-strong)] transition-colors"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        {/* Centered form */}
        <main className="flex-1 flex items-center justify-center py-10">
          {checking ? (
            <div className="text-sm text-[var(--ap-muted)]">Đang kiểm tra phiên đăng nhập…</div>
          ) : (
            <div className="w-full max-w-[390px] animate-page-in">
              <div className="mb-7">
                <PhoLabsLogo className="w-12 h-12 rounded-2xl mb-5 shadow-md lg:hidden" />
                <h1 className="text-2xl sm:text-3xl font-bold tight">Đăng nhập quản trị</h1>
                <p className="text-sm mt-2 text-[var(--ap-muted)] leading-relaxed">
                  Nhập tên đăng nhập và mật khẩu để truy cập bảng điều khiển {siteName}.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4 text-sm">
                <div>
                  <label htmlFor="loginUser" className="block font-semibold mb-1.5 text-[var(--ap-text)]">
                    Tên đăng nhập
                  </label>
                  <UiInput
                    id="loginUser"
                    type="text"
                    size="lg"
                    required
                    autoComplete="username"
                    placeholder="Nhập tên đăng nhập"
                    value={username}
                    onValueChange={setUsername}
                    start={<User />}
                  />
                </div>

                <div>
                  <label htmlFor="loginPass" className="block font-semibold mb-1.5 text-[var(--ap-text)]">
                    Mật khẩu
                  </label>
                  <UiInput
                    id="loginPass"
                    type={showPassword ? 'text' : 'password'}
                    size="lg"
                    required
                    autoComplete="current-password"
                    placeholder="Nhập mật khẩu"
                    value={password}
                    onValueChange={setPassword}
                    start={<Lock />}
                    clearable={false}
                    end={
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                        className="p-1 cursor-pointer opacity-75 hover:opacity-100"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    }
                  />
                </div>

                {error ? (
                  <div
                    role="alert"
                    className="px-3.5 py-2.5 rounded-xl text-[13px] font-medium"
                    style={{ background: 'var(--ap-red-bg)', color: 'var(--ap-red)' }}
                  >
                    {error}
                  </div>
                ) : null}

                <UiButton
                  type="submit"
                  variant="primary"
                  size="lg"
                  disabled={submitting}
                  className="w-full mt-2"
                >
                  {submitting ? 'Đang đăng nhập…' : 'Đăng nhập'}
                </UiButton>
              </form>

              <div className="mt-6 pt-5 border-t border-[var(--ap-border)] lg:hidden flex justify-center">
                <UiButton variant="ghost" size="sm" href="/" icon={<ArrowLeft />}>
                  Quay lại Trang chủ
                </UiButton>
              </div>
            </div>
          )}
        </main>

        <div className="text-center lg:text-left text-xs text-[var(--ap-muted)]">
          Dành riêng cho quản trị viên {siteName}
        </div>
      </div>
    </div>
  );
}
