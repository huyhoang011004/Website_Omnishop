import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { AccessDenied } from '@/components/layout/AccessDenied';
import { AdminLoading } from '@/components/layout/AdminLoading';
import type { UserRole } from '@/types';
import { useAdminAuthStore } from './auth.store';

interface ProtectedAdminRouteProps {
  isAdminOnly?: boolean;
  allowedRoles?: UserRole[];
}

export function ProtectedAdminRoute({
  isAdminOnly = false,
  allowedRoles,
}: ProtectedAdminRouteProps) {
  const location = useLocation();
  const user = useAdminAuthStore((state) => state.user);
  const isInitialized = useAdminAuthStore((state) => state.isInitialized);

  if (!isInitialized) {
    return <AdminLoading />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const isAllowedRole =
    user.role === 'admin' ||
    user.role === 'staff' ||
    user.role === 'branch_manager';
  if (!isAllowedRole) {
    return (
      <AccessDenied
        title="Không có quyền truy cập Admin"
        description="Tài khoản khách hàng không được phép truy cập hệ thống quản trị Di Động Việt."
      />
    );
  }

  if (allowedRoles && !allowedRoles.includes(user.role as UserRole)) {
    return (
      <AccessDenied
        title="Giới hạn quyền truy cập"
        description="Tài khoản của bạn không có quyền truy cập chức năng quản trị này."
      />
    );
  }

  if (isAdminOnly && user.role !== 'admin') {
    return (
      <AccessDenied
        title="Giới hạn quyền Quản trị viên"
        description="Chức năng này chỉ dành cho Quản trị viên (Admin). Tài khoản Nhân viên / Quản lý chi nhánh không có quyền truy cập."
      />
    );
  }

  return <Outlet />;
}
