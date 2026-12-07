import { HttpError } from './error-handler';

export interface HttpClientAuthConfig {
  getAccessToken: () => string | null;
  setAccessToken: (token: string | null) => void;
  onAuthFailure: () => void;
}

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  params?: Record<string, string | number | boolean | undefined | null>;
}

const API_PREFIX = '/api/v1';

let authConfig: HttpClientAuthConfig = {
  getAccessToken: () => null,
  setAccessToken: () => undefined,
  onAuthFailure: () => undefined,
};

let refreshPromise: Promise<string | null> | null = null;

export function configureHttpClient(config: HttpClientAuthConfig): void {
  authConfig = config;
}

export function resetRefreshStateForTests(): void {
  refreshPromise = null;
}

function buildUrl(
  path: string,
  params?: Record<string, string | number | boolean | undefined | null>,
): string {
  const base =
    path.startsWith('http://') ||
    path.startsWith('https://') ||
    path.startsWith('/api/')
      ? path
      : `${API_PREFIX}${path.startsWith('/') ? path : `/${path}`}`;

  if (!params) return base;

  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  }
  const qs = search.toString();
  return qs ? `${base}${base.includes('?') ? '&' : '?'}${qs}` : base;
}

function extractTokenFromRefreshPayload(payload: unknown): string | null {
  if (typeof payload !== 'object' || payload === null) return null;
  const record = payload as Record<string, unknown>;
  if (typeof record.accessToken === 'string') return record.accessToken;
  if (typeof record.data === 'object' && record.data !== null) {
    const nested = record.data as Record<string, unknown>;
    if (typeof nested.accessToken === 'string') return nested.accessToken;
  }
  return null;
}

async function performRefresh(): Promise<string | null> {
  try {
    const response = await fetch(`${API_PREFIX}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      return null;
    }

    const payload: unknown = await response.json();
    const newToken = extractTokenFromRefreshPayload(payload);
    if (newToken) {
      authConfig.setAccessToken(newToken);
      return newToken;
    }
    return null;
  } catch {
    return null;
  }
}

export async function getOrRefreshAccessToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = performRefresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

async function parseResponseBody(response: Response): Promise<unknown> {
  if (response.status === 204) return undefined;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return response.json();
  }
  const text = await response.text();
  return text || undefined;
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  options: RequestOptions = {},
  isRetry = false,
): Promise<T> {
  const { params, headers: customHeaders, ...restOptions } = options;
  const url = buildUrl(path, params);

  const headers = new Headers(customHeaders);
  const token = authConfig.getAccessToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let preparedBody: BodyInit | undefined;
  if (body instanceof FormData) {
    preparedBody = body;
  } else if (body !== undefined) {
    if (!headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    preparedBody = JSON.stringify(body);
  }

  const response = await fetch(url, {
    ...restOptions,
    method,
    headers,
    body: preparedBody,
    credentials: 'include',
  });

  if (
    response.status === 401 &&
    !isRetry &&
    !path.includes('/auth/refresh') &&
    !path.includes('/auth/login')
  ) {
    const newToken = await getOrRefreshAccessToken();
    if (newToken) {
      const retryHeaders = new Headers(customHeaders);
      retryHeaders.set('Authorization', `Bearer ${newToken}`);
      return request<T>(
        method,
        path,
        body,
        { ...options, headers: retryHeaders },
        true,
      );
    }

    authConfig.setAccessToken(null);
    authConfig.onAuthFailure();
    throw new HttpError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.', 401);
  }

  const data = await parseResponseBody(response);

  if (!response.ok) {
    const message =
      typeof data === 'object' &&
      data !== null &&
      'message' in data &&
      typeof (data as { message: unknown }).message === 'string'
        ? (data as { message: string }).message
        : `Yêu cầu thất bại (${response.status})`;
    throw new HttpError(message, response.status, data);
  }

  return data as T;
}

export const httpClient = {
  get: <T>(path: string, options?: RequestOptions) =>
    request<T>('GET', path, undefined, options),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>('POST', path, body, options),
  put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>('PUT', path, body, options),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>('PATCH', path, body, options),
  delete: <T>(path: string, options?: RequestOptions) =>
    request<T>('DELETE', path, undefined, options),
};
