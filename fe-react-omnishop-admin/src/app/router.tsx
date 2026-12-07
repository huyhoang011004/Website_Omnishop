import { createBrowserRouter } from 'react-router-dom';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { AccountsPage } from '@/features/accounts';
import { AnalyticsPage } from '@/features/analytics';
import { LoginPage } from '@/features/auth/LoginPage';
import { ProtectedAdminRoute } from '@/features/auth/ProtectedAdminRoute';
import { BannersPage } from '@/features/banners';
import { BlogsPage } from '@/features/blogs';
import { BranchesPage } from '@/features/branches';
import { CategoriesPage } from '@/features/categories';
import { ContactsPage } from '@/features/contacts';
import { DashboardPage } from '@/features/dashboard';
import { FlashSalePage } from '@/features/flashsales';
import { HomeSectionsPage } from '@/features/home-sections';
import { InventoryPage } from '@/features/inventory';
import { OrdersPage } from '@/features/orders';
import { ProductsPage } from '@/features/products';
import { SettingsPage } from '@/features/settings';
import { StudentVerificationsPage } from '@/features/student-verifications';
import { VouchersPage } from '@/features/vouchers';

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    element: <ProtectedAdminRoute />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          { path: '/', element: <DashboardPage /> },
          { path: '/orders', element: <OrdersPage /> },
          { path: '/inventory', element: <InventoryPage /> },
          { path: '/student-verifications', element: <StudentVerificationsPage /> },
          { path: '/blogs', element: <BlogsPage /> },
          { path: '/contacts', element: <ContactsPage /> },
          { path: '/branch/:branchId/dashboard', element: <DashboardPage /> },
          { path: '/branch/:branchId/orders', element: <OrdersPage /> },
          { path: '/branch/:branchId/inventory', element: <InventoryPage /> },
          { path: '/branch/:branchId/blogs', element: <BlogsPage /> },
          { path: '/branch/:branchId/contacts', element: <ContactsPage /> },
          {
            path: '/branch/:branchId/student-verifications',
            element: <StudentVerificationsPage />,
          },
          {
            element: <ProtectedAdminRoute allowedRoles={['admin', 'branch_manager']} />,
            children: [
              { path: '/analytics', element: <AnalyticsPage /> },
              { path: '/branch/:branchId/analytics', element: <AnalyticsPage /> },
            ],
          },
          {
            element: <ProtectedAdminRoute isAdminOnly />,
            children: [
              { path: '/branch/:branchId/staff', element: <AccountsPage /> },
              { path: '/products', element: <ProductsPage /> },
              { path: '/vouchers', element: <VouchersPage /> },
              { path: '/flashsales', element: <FlashSalePage /> },
              { path: '/banners', element: <BannersPage /> },
              { path: '/categories', element: <CategoriesPage /> },
              { path: '/home-sections', element: <HomeSectionsPage /> },
              { path: '/branches', element: <BranchesPage /> },
              { path: '/accounts', element: <AccountsPage /> },
              { path: '/settings', element: <SettingsPage /> },
            ],
          },
        ],
      },
    ],
  },
]);
