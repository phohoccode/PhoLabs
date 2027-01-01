import { Component, type ErrorInfo, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider } from '@/context/ToastContext';
import { AdminLoginPage } from './admin/AdminLoginPage';
import { AdminLayout } from './admin/AdminLayout';
import { AdminOverviewTab } from './admin/AdminOverviewTab';
import { AdminProjectsTab } from './admin/AdminProjectsTab';
import { AdminReleasesTab } from './admin/AdminReleasesTab';
import { AdminUsersTab } from './admin/AdminUsersTab';
import { AdminReviewsTab } from './admin/AdminReviewsTab';
import { AdminFeedbackTab } from './admin/AdminFeedbackTab';
import { AdminR2Tab } from './admin/AdminR2Tab';
import { AdminSettingsTab } from './admin/AdminSettingsTab';

class AdminErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Đã xảy ra lỗi hiển thị.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[AdminErrorBoundary]', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center px-6 bg-[var(--ap-bg)] text-[var(--ap-text)]">
          <div className="max-w-md w-full text-center space-y-4">
            <h1 className="text-xl font-bold">Không thể hiển thị trang quản trị</h1>
            <p className="text-sm text-[var(--ap-muted)]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="h-10 px-5 rounded-full text-sm font-semibold text-white bg-[#0071E3] hover:bg-[#0066CC] cursor-pointer"
            >
              Tải lại trang
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function AdminApp() {
  return (
    <AdminErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<AdminOverviewTab />} />
                <Route path="projects" element={<AdminProjectsTab />} />
                <Route path="releases" element={<AdminReleasesTab />} />
                <Route path="users" element={<AdminUsersTab />} />
                <Route path="reviews" element={<AdminReviewsTab />} />
                <Route path="feedback" element={<AdminFeedbackTab />} />
                <Route path="files" element={<AdminR2Tab />} />
                <Route path="r2" element={<Navigate to="/admin/files" replace />} />
                <Route path="settings" element={<AdminSettingsTab />} />
              </Route>
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </ThemeProvider>
    </AdminErrorBoundary>
  );
}
