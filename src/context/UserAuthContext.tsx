import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from '@/lib/api';
import type { PublicUser } from '@/lib/types';
import { useToast } from '@/context/ToastContext';

interface UserAuthContextValue {
  user: PublicUser | null;
  configured: boolean;
  loading: boolean;
  loginWithGoogle: (redirectPath?: string) => void;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const UserAuthContext = createContext<UserAuthContextValue>({
  user: null,
  configured: false,
  loading: true,
  loginWithGoogle: () => {},
  logout: async () => {},
  refreshUser: async () => {},
});

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  google_not_configured: 'Tính năng đăng nhập Google hiện đang tạm bảo trì. Vui lòng thử lại sau.',
  cancelled: 'Bạn đã hủy đăng nhập Google.',
  invalid_state: 'Phiên xác thực đã hết hạn, vui lòng thử lại.',
  token_failed: 'Không thể kết nối xác thực với Google, vui lòng thử lại.',
  profile_failed: 'Không thể đọc thông tin tài khoản Google.',
  oauth_error: 'Đăng nhập Google gặp lỗi, vui lòng thử lại sau.',
};

interface UserAuthProviderProps {
  initialUser?: PublicUser | null;
  children: ReactNode;
}

export function UserAuthProvider({ initialUser = null, children }: UserAuthProviderProps) {
  const { showToast } = useToast();
  const [user, setUser] = useState<PublicUser | null>(initialUser);
  const [configured, setConfigured] = useState(Boolean(initialUser));
  const [loading, setLoading] = useState(!initialUser);

  useEffect(() => {
    if (initialUser) {
      setUser(initialUser);
      setLoading(false);
    }
  }, [initialUser]);

  const refreshUser = useCallback(async () => {
    try {
      const res = await api.userMe();
      setConfigured(Boolean(res.configured));
      setUser(res.authenticated && res.user ? res.user : null);
    } catch {
      // Keep SSR user if already known; otherwise null
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
    const onPageLoad = () => {
      refreshUser();
    };
    document.addEventListener('astro:page-load', onPageLoad);
    return () => document.removeEventListener('astro:page-load', onPageLoad);
  }, [refreshUser]);

  // Display OAuth redirect error toast if present and clean URL
  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      const errCode = url.searchParams.get('auth_error');
      if (errCode) {
        showToast(
          'Đăng nhập Google chưa hoàn tất',
          AUTH_ERROR_MESSAGES[errCode] || 'Vui lòng thử lại.'
        );
        url.searchParams.delete('auth_error');
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      }
    } catch {
      // ignore
    }
  }, [showToast]);

  const loginWithGoogle = useCallback((redirectPath?: string) => {
    const target = redirectPath || window.location.pathname + window.location.search;
    window.location.href = `/api/auth/google?redirect=${encodeURIComponent(target)}`;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.userLogout();
      setUser(null);
      showToast('Đã đăng xuất tài khoản Google');
    } catch {
      showToast('Không thể đăng xuất, vui lòng thử lại.');
    }
  }, [showToast]);

  return (
    <UserAuthContext.Provider value={{ user, configured, loading, loginWithGoogle, logout, refreshUser }}>
      {children}
    </UserAuthContext.Provider>
  );
}

export function useUserAuth() {
  return useContext(UserAuthContext);
}
