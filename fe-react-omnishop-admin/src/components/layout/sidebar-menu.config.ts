import type { ComponentType } from 'react';
import type { UserRole } from '@/types';
import {
  Users,
  ShoppingBag,
  ClipboardList,
  BarChart3,
  FolderTree,
  Ticket,
  Newspaper,
  PackageOpen,
  Building2,
  DollarSign,
  PieChart,
  Briefcase,
  FileText,
  Settings2,
  Megaphone,
  Zap,
  Image,
  Headset,
  GraduationCap,
  LayoutGrid,
  Sliders,
} from 'lucide-react';

export type SidebarFeatureFlag =
  | 'multiBranchEnabled'
  | 'enableFlashSale'
  | 'enableStudentVerification';

export interface SidebarMenuItem {
  title: string;
  href: string;
  icon: ComponentType<{ size?: number; className?: string }>;
  isAdminOnly?: boolean;
  allowedRoles?: UserRole[];
  featureFlag?: SidebarFeatureFlag;
}

export interface SidebarMenuGroup {
  groupLabel: string;
  icon: ComponentType<{ size?: number; className?: string }>;
  isAdminOnly?: boolean;
  items: SidebarMenuItem[];
}

export const SIDEBAR_MENU_GROUPS: SidebarMenuGroup[] = [
  {
    groupLabel: 'Báo cáo & Thống kê',
    icon: PieChart,
    items: [
      { title: 'Tổng quan', href: '/', icon: BarChart3 },
      {
        title: 'Doanh thu & Phân tích',
        href: '/analytics',
        icon: DollarSign,
        allowedRoles: ['admin', 'branch_manager'],
      },
    ],
  },
  {
    groupLabel: 'Quản lý Nghiệp vụ',
    icon: Briefcase,
    items: [
      { title: 'Quản lý Đơn hàng', href: '/orders', icon: ClipboardList },
      {
        title: 'Quản lý Sản phẩm',
        href: '/products',
        icon: ShoppingBag,
        isAdminOnly: true,
      },
      { title: 'Quản lý tồn kho', href: '/inventory', icon: PackageOpen },
    ],
  },
  {
    groupLabel: 'Chiến dịch Marketing',
    icon: Megaphone,
    items: [
      {
        title: 'Duyệt hồ sơ HSSV',
        href: '/student-verifications',
        icon: GraduationCap,
        featureFlag: 'enableStudentVerification',
      },
      {
        title: 'Quản lý Voucher',
        href: '/vouchers',
        icon: Ticket,
        isAdminOnly: true,
      },
      {
        title: 'Quản lý Flash Sale',
        href: '/flashsales',
        icon: Zap,
        isAdminOnly: true,
        featureFlag: 'enableFlashSale',
      },
      {
        title: 'Quản lý Banner',
        href: '/banners',
        icon: Image,
        isAdminOnly: true,
      },
    ],
  },
  {
    groupLabel: 'Tin tức & CSKH',
    icon: FileText,
    items: [
      { title: 'Tin tức công nghệ', href: '/blogs', icon: Newspaper },
      { title: 'Chăm sóc khách hàng', href: '/contacts', icon: Headset },
    ],
  },
  {
    groupLabel: 'Quản trị Hệ thống',
    icon: Settings2,
    isAdminOnly: true,
    items: [
      { title: 'Quản lý Danh mục', href: '/categories', icon: FolderTree },
      { title: 'Block Trang chủ', href: '/home-sections', icon: LayoutGrid },
      {
        title: 'Quản lý Chi nhánh',
        href: '/branches',
        icon: Building2,
        featureFlag: 'multiBranchEnabled',
      },
      { title: 'Quản lý Tài khoản', href: '/accounts', icon: Users },
      { title: 'Cấu hình Cửa hàng', href: '/settings', icon: Sliders },
    ],
  },
];

export const DEFAULT_OPEN_GROUPS: Record<string, boolean> = {
  'Báo cáo & Thống kê': true,
  'Quản lý Nghiệp vụ': true,
  'Chiến dịch Marketing': true,
  'Tin tức & CSKH': true,
  'Quản trị Hệ thống': true,
};
