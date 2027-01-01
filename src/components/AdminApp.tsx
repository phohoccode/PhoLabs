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

export function AdminApp() {
  return (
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
  );
}
