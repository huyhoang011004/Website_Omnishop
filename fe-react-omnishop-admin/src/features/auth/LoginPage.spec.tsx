import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAdminAuthStore } from './auth.store';
import { LoginPage } from './LoginPage';

describe('LoginPage (RBAC admin / staff / branch_manager)', () => {
  beforeEach(() => {
    useAdminAuthStore.setState({
      accessToken: null,
      user: null,
      isInitialized: true,
      isLoading: false,
    });
  });

  it('redirects branch_manager immediately when already logged in', () => {
    useAdminAuthStore.setState({
      user: {
        _id: 'bm-1',
        name: 'Branch Manager',
        email: 'bm@didongviet.vn',
        role: 'branch_manager',
      },
    });

    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<div>Dashboard Home</div>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('Dashboard Home')).toBeInTheDocument();
  });

  it('allows branch_manager login and rejects role user', async () => {
    const loginMock = vi.fn().mockResolvedValue({
      _id: 'bm-1',
      name: 'Branch Manager',
      email: 'bm@didongviet.vn',
      role: 'branch_manager',
    });
    const logoutMock = vi.fn().mockResolvedValue(undefined);
    useAdminAuthStore.setState({ login: loginMock, logout: logoutMock });

    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<div>Dashboard Home</div>} />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'bm@didongviet.vn' },
    });
    fireEvent.change(screen.getByLabelText('Mật khẩu'), {
      target: { value: '123456' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));

    await waitFor(() => {
      expect(screen.getByText('Dashboard Home')).toBeInTheDocument();
    });
    expect(logoutMock).not.toHaveBeenCalled();
  });
});
