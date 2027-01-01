import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider } from '@/context/ToastContext';
import { AdminLoginPage } from './admin/AdminLoginPage';
import { AdminLayout } from './admin/AdminLayout';
import { AdminProjectsTab } from './admin/AdminProjectsTab';
import { AdminReleasesTab } from './admin/AdminReleasesTab';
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
              <Route index element={<Navigate to="/admin/projects" replace />} />
              <Route path="projects" element={<AdminProjectsTab />} />
              <Route path="releases" element={<AdminReleasesTab />} />
              <Route path="r2" element={<AdminR2Tab />} />
              <Route path="settings" element={<AdminSettingsTab />} />
            </Route>
            <Route path="*" element={<Navigate to="/admin/projects" replace />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </ThemeProvider>
  );
}
