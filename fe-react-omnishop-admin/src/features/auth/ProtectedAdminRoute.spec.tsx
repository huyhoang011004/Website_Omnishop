import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import type { User } from '@/types';
import { useAdminAuthStore } from './auth.store';
import { ProtectedAdminRoute } from './ProtectedAdminRoute';

const baseUser: User = {
  _id: 'u1',
  name: 'Test User',
  email: 'test@didongviet.vn',
  role: 'user',
};

function renderWithRouter(
  initialPath: string,
  isAdminOnly = false,
  allowedRoles?: Array<'admin' | 'staff' | 'branch_manager'>,
) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/login" element={<div>Login Page</div>} />
        <Route
          element={
            <ProtectedAdminRoute
              isAdminOnly={isAdminOnly}
              allowedRoles={allowedRoles}
            />
          }
        >
          <Route path="/protected" element={<div>Protected Content</div>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('ProtectedAdminRoute', () => {
  beforeEach(() => {
    useAdminAuthStore.setState({
      accessToken: null,
      user: null,
      isInitialized: true,
      isLoading: false,
    });
  });

  it('chuyển hướng về /login khi chưa đăng nhập', () => {
    renderWithRouter('/protected');
    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });

  it('chặn role user truy cập khu vực Admin', () => {
    useAdminAuthStore.setState({ user: { ...baseUser, role: 'user' } });
    renderWithRouter('/protected');
    expect(screen.getByText('Không có quyền truy cập Admin')).toBeInTheDocument();
  });

  it('cho phép staff truy cập route thông thường nhưng chặn ở route isAdminOnly', () => {
    useAdminAuthStore.setState({ user: { ...baseUser, role: 'staff' } });

    const { unmount } = renderWithRouter('/protected', false);
    expect(screen.getByText('Protected Content')).toBeInTheDocument();
    unmount();

    renderWithRouter('/protected', true);
    expect(screen.getByText('Giới hạn quyền Quản trị viên')).toBeInTheDocument();
  });

  it('cho phép admin truy cập cả route isAdminOnly', () => {
    useAdminAuthStore.setState({ user: { ...baseUser, role: 'admin' } });
    renderWithRouter('/protected', true);
    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });

  it('cho phép branch_manager truy cập route allowedRoles=[admin, branch_manager] nhưng chặn ở isAdminOnly', () => {
    useAdminAuthStore.setState({ user: { ...baseUser, role: 'branch_manager' } });

    const { unmount } = renderWithRouter('/protected', false, [
      'admin',
      'branch_manager',
    ]);
    expect(screen.getByText('Protected Content')).toBeInTheDocument();
    unmount();

    renderWithRouter('/protected', true);
    expect(screen.getByText('Giới hạn quyền Quản trị viên')).toBeInTheDocument();
  });
});
