const RAW_API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
export const API_V1_URL = RAW_API_URL.endsWith('/api/v1')
  ? RAW_API_URL
  : `${RAW_API_URL}/api/v1`;

export interface ServerFetchOptions {
  revalidate?: number;
  tags?: string[];
  cache?: RequestCache;
}

export async function serverFetchJson<T>(
  endpoint: string,
  options: ServerFetchOptions = {},
): Promise<T | null> {
  const { revalidate = 300, tags, cache } = options;
  const url = endpoint.startsWith('http')
    ? endpoint
    : `${API_V1_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  try {
    const fetchInit: RequestInit & { next?: { revalidate?: number; tags?: string[] } } = {
      headers: { Accept: 'application/json' },
    };

    if (cache) {
      fetchInit.cache = cache;
    } else {
      fetchInit.next = { revalidate, ...(tags?.length ? { tags } : {}) };
    }

    const res = await fetch(url, fetchInit);
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}
