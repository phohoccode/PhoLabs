import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Lock, User } from 'lucide-react';
import { UiButton } from '@/components/ui/UiButton';
import { UiInput } from '@/components/ui/UiInput';
import { api, ApiError } from '@/lib/api';
import { Navbar } from '@/components/Navbar';
import { useToast } from '@/context/ToastContext';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [siteName, setSiteName] = useState('ipa.phodev.xyz');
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
      showToast('Đăng nhập thành công', 'Phiên quản trị đã sẵn sàng.');
      navigate('/admin', { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Không thể kết nối máy chủ xác thực.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--ap-bg)]">
      <Navbar siteName={siteName} />

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        {checking ? (
          <div className="text-xs text-[var(--ap-muted)]">Đang kiểm tra phiên đăng nhập…</div>
        ) : (
          <div className="w-full max-w-[390px] rounded-[24px] p-7 sm:p-8 border border-[var(--ap-border)] bg-[var(--ap-card-strong)] shadow-[var(--ap-shadow-lg)]">
            <div className="flex flex-col items-center text-center mb-6">
              <div
                className="app-squircle w-14 h-14 flex items-center justify-center text-white mb-4"
                style={{ background: 'linear-gradient(145deg, #0A84FF 0%, #0055D4 100%)' }}
              >
                <Lock className="w-6 h-6" strokeWidth={2.2} />
              </div>
              <h1 className="text-xl font-bold tight">Đăng nhập quản trị</h1>
              <p className="text-xs mt-1.5 text-[var(--ap-muted)]">
                Xác thực qua Workers Secrets (<code className="font-mono">HttpOnly</code> HMAC-SHA256)
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label htmlFor="loginUser" className="block font-medium mb-1.5 text-[var(--ap-muted)]">
                  Tên đăng nhập
                </label>
                <UiInput
                  id="loginUser"
                  type="text"
                  required
                  autoComplete="username"
                  placeholder="admin"
                  value={username}
                  onValueChange={setUsername}
                  start={<User />}
                />
              </div>

              <div>
                <label htmlFor="loginPass" className="block font-medium mb-1.5 text-[var(--ap-muted)]">
                  Mật khẩu
                </label>
                <UiInput
                  id="loginPass"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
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
                  className="px-3.5 py-2.5 rounded-xl font-medium"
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
                className="w-full mt-1"
              >
                {submitting ? 'Đang xác thực…' : 'Đăng nhập'}
              </UiButton>
            </form>

            <div className="mt-6 pt-4 flex justify-center border-t border-[var(--ap-border)]">
              <UiButton variant="ghost" size="sm" href="/" icon={<ArrowLeft />}>
                Quay lại Trang chủ
              </UiButton>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
