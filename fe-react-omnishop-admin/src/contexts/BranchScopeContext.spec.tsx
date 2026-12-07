import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAdminAuthStore } from '@/features/auth/auth.store';
import { httpClient } from '@/lib/http-client';
import { useBranchScope } from './branch-scope';
import { BranchScopeProvider } from './BranchScopeContext';

function ScopeProbe() {
  const scope = useBranchScope();
  return (
    <div>
      <span data-testid="branch-id">{scope.activeBranchId ?? 'none'}</span>
      <span data-testid="branch-name">{scope.activeBranchName ?? 'none'}</span>
      <span data-testid="locked">{String(scope.isBranchLocked)}</span>
      <span data-testid="multi">{String(scope.multiBranchEnabled)}</span>
    </div>
  );
}

function renderScope(initialPath: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route
            path="/branch/:branchId/dashboard"
            element={
              <BranchScopeProvider>
                <ScopeProbe />
              </BranchScopeProvider>
            }
          />
          <Route
            path="/"
            element={
              <BranchScopeProvider>
                <ScopeProbe />
              </BranchScopeProvider>
            }
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('BranchScopeProvider', () => {
  beforeEach(() => {
    useAdminAuthStore.setState({
      accessToken: 'token',
      user: {
        _id: 'admin-1',
        name: 'Admin',
        email: 'admin@didongviet.vn',
        role: 'admin',
      },
      isInitialized: true,
      isLoading: false,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('locks scope to URL :branchId and resolves branch name', async () => {
    vi.spyOn(httpClient, 'get').mockImplementation(async (url: string) => {
      if (url === '/settings/public') {
        return { multiBranchEnabled: true, defaultBranchId: null };
      }
      if (url === '/branches') {
        return [{ _id: 'b-q1', name: 'Chi nhánh Quận 1' }];
      }
      return {};
    });

    renderScope('/branch/b-q1/dashboard');

    await waitFor(() => {
      expect(screen.getByTestId('branch-name')).toHaveTextContent('Chi nhánh Quận 1');
    });
    expect(screen.getByTestId('branch-id')).toHaveTextContent('b-q1');
    expect(screen.getByTestId('locked')).toHaveTextContent('true');
  });

  it('locks scope to assignedBranch for branch_manager even on root route', async () => {
    useAdminAuthStore.setState({
      user: {
        _id: 'bm-1',
        name: 'Manager',
        email: 'bm@didongviet.vn',
        role: 'branch_manager',
        assignedBranch: 'b-q7',
      },
    });
    vi.spyOn(httpClient, 'get').mockImplementation(async (url: string) => {
      if (url === '/settings/public') {
        return { multiBranchEnabled: true, defaultBranchId: null };
      }
      if (url === '/branches') {
        return [{ _id: 'b-q7', name: 'Chi nhánh Quận 7' }];
      }
      return {};
    });

    renderScope('/');

    await waitFor(() => {
      expect(screen.getByTestId('branch-name')).toHaveTextContent('Chi nhánh Quận 7');
    });
    expect(screen.getByTestId('branch-id')).toHaveTextContent('b-q7');
    expect(screen.getByTestId('locked')).toHaveTextContent('true');
  });

  it('locks scope to defaultBranchId when multiBranchEnabled is false', async () => {
    vi.spyOn(httpClient, 'get').mockImplementation(async (url: string) => {
      if (url === '/settings/public') {
        return { multiBranchEnabled: false, defaultBranchId: 'b-default' };
      }
      if (url === '/branches') {
        return [{ _id: 'b-default', name: 'Chi nhánh Mặc định' }];
      }
      return {};
    });

    renderScope('/');

    await waitFor(() => {
      expect(screen.getByTestId('branch-name')).toHaveTextContent('Chi nhánh Mặc định');
    });
    expect(screen.getByTestId('branch-id')).toHaveTextContent('b-default');
    expect(screen.getByTestId('locked')).toHaveTextContent('true');
    expect(screen.getByTestId('multi')).toHaveTextContent('false');
  });
});
