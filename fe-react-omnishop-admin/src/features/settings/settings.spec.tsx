import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AdminHeader } from '@/components/layout/AdminHeader';
import { AdminSidebar } from '@/components/layout/AdminSidebar';
import { storeSettingsSchema } from './settings.schema';
import type { StoreSettings } from './settings.types';

const baseSettings: StoreSettings = {
  storeName: 'Fashion Hub',
  tagline: 'Thời trang',
  logoUrl: 'https://example.com/logo.png',
  faviconUrl: '',
  primaryColor: '#111827',
  hotline: '1900.1234',
  supportEmail: 'hi@fashionhub.vn',
  seoTitle: '',
  seoDescription: '',
  freeShippingThreshold: 500000,
  defaultShippingFee: 30000,
  multiBranchEnabled: false,
  defaultBranchId: null,
  enableTradeIn: false,
  enableStudentVerification: false,
  enableFlashSale: false,
  enableChatbot: false,
};

const adminUser = {
  _id: 'u1',
  name: 'Admin User',
  email: 'admin@fashionhub.vn',
  role: 'admin' as const,
};

describe('White-Label Admin Layout & Feature Flags', () => {
  it('hiển thị storeName và logo từ StoreSettings trên AdminHeader', () => {
    render(
      <MemoryRouter>
        <AdminHeader
          sidebarOpen={false}
          setSidebarOpen={() => undefined}
          user={adminUser}
          handleLogout={async () => undefined}
          storeName={baseSettings.storeName}
          logoUrl={baseSettings.logoUrl}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText('Fashion Hub')).toBeInTheDocument();
    const logo = screen.getByRole('img', { name: 'Fashion Hub' });
    expect(logo).toHaveAttribute('src', 'https://example.com/logo.png');
  });

  it('ẩn menu Flash Sale, Duyệt hồ sơ HSSV và Chi nhánh khi feature flags tắt', () => {
    render(
      <MemoryRouter>
        <AdminSidebar
          sidebarOpen={false}
          setSidebarOpen={() => undefined}
          user={adminUser}
          settings={baseSettings}
        />
      </MemoryRouter>,
    );

    expect(screen.queryByText('Quản lý Flash Sale')).not.toBeInTheDocument();
    expect(screen.queryByText('Duyệt hồ sơ HSSV')).not.toBeInTheDocument();
    expect(screen.queryByText('Quản lý Chi nhánh')).not.toBeInTheDocument();
    expect(screen.getByText('Cấu hình Cửa hàng')).toBeInTheDocument();
    expect(screen.getByText('Block Trang chủ')).toBeInTheDocument();
  });

  it('hiển thị lại các menu khi feature flags được bật', () => {
    render(
      <MemoryRouter>
        <AdminSidebar
          sidebarOpen={false}
          setSidebarOpen={() => undefined}
          user={adminUser}
          settings={{
            ...baseSettings,
            multiBranchEnabled: true,
            enableFlashSale: true,
            enableStudentVerification: true,
          }}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText('Quản lý Flash Sale')).toBeInTheDocument();
    expect(screen.getByText('Duyệt hồ sơ HSSV')).toBeInTheDocument();
    expect(screen.getByText('Quản lý Chi nhánh')).toBeInTheDocument();
  });

  it('chặn URL logo/favicon chứa javascript: trong storeSettingsSchema', () => {
    const invalid = storeSettingsSchema.safeParse({
      ...baseSettings,
      logoUrl: 'javascript:alert(1)',
    });
    expect(invalid.success).toBe(false);

    const valid = storeSettingsSchema.safeParse({
      ...baseSettings,
      logoUrl: '/uploads/settings/logo.png',
      faviconUrl: '',
    });
    expect(valid.success).toBe(true);
  });
});
