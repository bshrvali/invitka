import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { I18nProvider } from './i18n/I18nContext';
import { AdminEditPage } from './pages/AdminEditPage';
import { AdminPage } from './pages/AdminPage';
import { CreatePage } from './pages/CreatePage';
import { InvitePage } from './pages/InvitePage';

export default function App() {
  return (
    <I18nProvider>
      <BrowserRouter>
        <AppShell>
          <Routes>
            <Route path="/" element={<CreatePage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/admin/:id" element={<AdminEditPage />} />
            <Route path="/i/:id" element={<InvitePage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppShell>
      </BrowserRouter>
    </I18nProvider>
  );
}
