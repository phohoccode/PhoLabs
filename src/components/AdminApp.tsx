import { Component, lazy, Suspense, useEffect, type ErrorInfo, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider } from '@/context/ToastContext';
import { AdminLayout } from './admin/AdminLayout';

const AdminLoginPage = lazy(() =>
  import('./admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const AdminOverviewTab = lazy(() =>
  import('./admin/AdminOverviewTab').then((m) => ({ default: m.AdminOverviewTab }))
);
const AdminProjectsTab = lazy(() =>
  import('./admin/AdminProjectsTab').then((m) => ({ default: m.AdminProjectsTab }))
);
const AdminTaxonomyTab = lazy(() =>
  import('./admin/AdminTaxonomyTab').then((m) => ({ default: m.AdminTaxonomyTab }))
);
const AdminReleasesTab = lazy(() =>
  import('./admin/AdminReleasesTab').then((m) => ({ default: m.AdminReleasesTab }))
);
const AdminUsersTab = lazy(() =>
  import('./admin/AdminUsersTab').then((m) => ({ default: m.AdminUsersTab }))
);
const AdminReviewsTab = lazy(() =>
  import('./admin/AdminReviewsTab').then((m) => ({ default: m.AdminReviewsTab }))
);
const AdminFeedbackTab = lazy(() =>
  import('./admin/AdminFeedbackTab').then((m) => ({ default: m.AdminFeedbackTab }))
);
const AdminR2Tab = lazy(() =>
  import('./admin/AdminR2Tab').then((m) => ({ default: m.AdminR2Tab }))
);
const AdminSettingsTab = lazy(() =>
  import('./admin/AdminSettingsTab').then((m) => ({ default: m.AdminSettingsTab }))
);

function RouteLoadingFallback() {
  return (
    <div className="min-h-[45vh] flex items-center justify-center text-sm text-[var(--ap-muted)]">
      Đang tải…
    </div>
  );
}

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
  useEffect(() => {
    document.getElementById('admin-boot-loader')?.remove();
  }, []);

  return (
    <AdminErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <BrowserRouter>
            <Suspense fallback={<RouteLoadingFallback />}>
              <Routes>
                <Route path="/admin/login" element={<AdminLoginPage />} />
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<AdminOverviewTab />} />
                  <Route path="projects" element={<AdminProjectsTab />} />
                  <Route path="taxonomy" element={<AdminTaxonomyTab />} />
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
            </Suspense>
          </BrowserRouter>
        </ToastProvider>
      </ThemeProvider>
    </AdminErrorBoundary>
  );
}
