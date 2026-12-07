import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetRefreshStateForTests } from '@/lib/http-client';
import { useAdminAuthStore } from './auth.store';

describe('useAdminAuthStore.bootstrapSession', () => {
  beforeEach(() => {
    resetRefreshStateForTests();
    useAdminAuthStore.setState({
      accessToken: null,
      user: null,
      isInitialized: false,
      isLoading: false,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('chỉ gọi /auth/refresh đúng 1 lần khi bootstrapSession chạy 2 lần song song trong StrictMode', async () => {
    let refreshCount = 0;
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/api/v1/auth/refresh') {
        refreshCount += 1;
        await new Promise((resolve) => setTimeout(resolve, 15));
        return new Response(JSON.stringify({ accessToken: 'boot-token' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url === '/api/v1/accounts/profile') {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              _id: 'admin-1',
              name: 'Admin',
              email: 'admin@didongviet.vn',
              role: 'admin',
            },
          }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          },
        );
      }
      return new Response(null, { status: 404 });
    });

    vi.stubGlobal('fetch', fetchMock);

    await Promise.all([
      useAdminAuthStore.getState().bootstrapSession(),
      useAdminAuthStore.getState().bootstrapSession(),
    ]);

    expect(refreshCount).toBe(1);
    expect(useAdminAuthStore.getState().accessToken).toBe('boot-token');
    expect(useAdminAuthStore.getState().user?.role).toBe('admin');
    expect(useAdminAuthStore.getState().isInitialized).toBe(true);
  });

  it('unwraps nested { user, studentProfile } from NestJS /accounts/profile', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/api/v1/auth/refresh') {
        return new Response(JSON.stringify({ accessToken: 'boot-token-2' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url === '/api/v1/accounts/profile') {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              user: {
                _id: 'bm-1',
                name: 'Manager',
                email: 'bm@didongviet.vn',
                role: 'branch_manager',
                assignedBranch: 'branch-q1',
              },
              studentProfile: null,
            },
          }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          },
        );
      }
      return new Response(null, { status: 404 });
    });

    vi.stubGlobal('fetch', fetchMock);
    await useAdminAuthStore.getState().bootstrapSession();

    expect(useAdminAuthStore.getState().user?.role).toBe('branch_manager');
    expect(useAdminAuthStore.getState().user?.assignedBranch).toBe('branch-q1');
  });
});
