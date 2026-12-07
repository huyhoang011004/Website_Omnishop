import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  configureHttpClient,
  httpClient,
  resetRefreshStateForTests,
} from './http-client';
import { extractErrorMessage, HttpError } from './error-handler';
import {
  formatVnDate,
  formatVnDateTime,
  parseVnDateEndOfDay,
  parseVnDateStartOfDay,
  toVnDateInputValue,
} from './vn-date';

describe('httpClient (Spec-locked Test)', () => {
  let currentToken: string | null = 'initial-token';
  const onAuthFailure = vi.fn();

  beforeEach(() => {
    currentToken = 'initial-token';
    onAuthFailure.mockReset();
    resetRefreshStateForTests();
    configureHttpClient({
      getAccessToken: () => currentToken,
      setAccessToken: (token) => {
        currentToken = token;
      },
      onAuthFailure,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('tự động gắn Authorization Bearer header khi có accessToken', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const res = await httpClient.get<{ ok: boolean }>('/admin/accounts');
    expect(res).toEqual({ ok: true });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const headers = new Headers(init.headers);
    expect(headers.get('Authorization')).toBe('Bearer initial-token');
  });

  it('chỉ gọi POST /api/v1/auth/refresh đúng 1 lần khi 2 request song song nhận 401', async () => {
    let refreshCallCount = 0;

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const headers = new Headers(init?.headers);

      if (url === '/api/v1/auth/refresh') {
        refreshCallCount += 1;
        await new Promise((resolve) => setTimeout(resolve, 20));
        return new Response(JSON.stringify({ accessToken: 'refreshed-token' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (headers.get('Authorization') === 'Bearer initial-token') {
        return new Response(JSON.stringify({ message: 'Unauthorized' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (headers.get('Authorization') === 'Bearer refreshed-token') {
        return new Response(JSON.stringify({ url }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      return new Response(JSON.stringify({ message: 'Forbidden' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    vi.stubGlobal('fetch', fetchMock);

    const [res1, res2] = await Promise.all([
      httpClient.get<{ url: string }>('/categories'),
      httpClient.get<{ url: string }>('/branches'),
    ]);

    expect(refreshCallCount).toBe(1);
    expect(currentToken).toBe('refreshed-token');
    expect(res1.url).toBe('/api/v1/categories');
    expect(res2.url).toBe('/api/v1/branches');
    expect(onAuthFailure).not.toHaveBeenCalled();
  });

  it('gọi onAuthFailure và xóa token khi /auth/refresh thất bại', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/api/v1/auth/refresh') {
        return new Response(JSON.stringify({ message: 'Refresh expired' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ message: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    vi.stubGlobal('fetch', fetchMock);

    await expect(httpClient.get('/admin/accounts')).rejects.toThrow(HttpError);
    expect(currentToken).toBeNull();
    expect(onAuthFailure).toHaveBeenCalledTimes(1);
  });
});

describe('extractErrorMessage', () => {
  it('bóc lỗi an toàn từ HttpError, Error, string và unknown object', () => {
    expect(
      extractErrorMessage(
        new HttpError('Bad Request', 400, { message: ['Email không hợp lệ', 'Tên quá ngắn'] }),
      ),
    ).toBe('Email không hợp lệ, Tên quá ngắn');

    expect(
      extractErrorMessage(new HttpError('Not Found', 404, { message: 'Không tìm thấy' })),
    ).toBe('Không tìm thấy');

    expect(extractErrorMessage(new Error('Lỗi mạng'))).toBe('Lỗi mạng');
    expect(extractErrorMessage('Lỗi chuỗi')).toBe('Lỗi chuỗi');
    expect(extractErrorMessage({ message: 'Lỗi object' })).toBe('Lỗi object');
    expect(extractErrorMessage(null, 'Mặc định')).toBe('Mặc định');
    expect(extractErrorMessage(12345, 'Mặc định')).toBe('Mặc định');
  });
});

describe('vn-date helpers (Asia/Ho_Chi_Minh)', () => {
  it('format và parse ngày chính xác theo múi giờ Việt Nam', () => {
    const iso = '2026-12-06T17:30:00.000Z'; // 00:30 ngày 07/12/2026 tại VN (+07:00)
    expect(toVnDateInputValue(iso)).toBe('2026-12-07');
    expect(formatVnDate(iso)).toBe('07/12/2026');
    expect(formatVnDateTime(iso)).toContain('07/12/2026');

    const start = parseVnDateStartOfDay('2026-12-06');
    const end = parseVnDateEndOfDay('2026-12-06');
    expect(start.toISOString()).toBe('2026-12-05T17:00:00.000Z');
    expect(end.toISOString()).toBe('2026-12-06T16:59:59.999Z');
    expect(formatVnDate(null)).toBe('—');
  });
});
