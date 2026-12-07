import { useEffect, useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { BranchScopeProvider } from '@/contexts/BranchScopeContext';
import { useAdminAuthStore } from '@/features/auth/auth.store';
import { usePublicStoreSettings } from '@/features/settings';
import { resolveImageUrl } from '@/lib/utils';
import { AdminHeader } from './AdminHeader';
import { AdminSidebar } from './AdminSidebar';

export function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const user = useAdminAuthStore((state) => state.user);
  const logout = useAdminAuthStore((state) => state.logout);
  const navigate = useNavigate();
  const { data: settings } = usePublicStoreSettings();

  useEffect(() => {
    if (!settings) return;
    if (settings.storeName) {
      document.title = `${settings.storeName} Admin`;
    }
    if (settings.primaryColor) {
      document.documentElement.style.setProperty('--primary', settings.primaryColor);
      document.documentElement.style.setProperty(
        '--color-didongviet-red',
        settings.primaryColor,
      );
    }
    if (settings.faviconUrl) {
      let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = resolveImageUrl(settings.faviconUrl);
    }
  }, [settings]);

  if (!user) return null;

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
      <AdminHeader
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        user={user}
        handleLogout={handleLogout}
        storeName={settings?.storeName}
        logoUrl={settings?.logoUrl}
      />
      <div className="flex flex-1 min-w-0">
        <AdminSidebar
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
          user={user}
          sidebarCollapsed={sidebarCollapsed}
          setSidebarCollapsed={setSidebarCollapsed}
          settings={settings}
        />
        <main className="flex-1 min-w-0 p-4 sm:p-6 overflow-x-hidden">
          <BranchScopeProvider>
            <Outlet />
          </BranchScopeProvider>
        </main>
      </div>
    </div>
  );
}
