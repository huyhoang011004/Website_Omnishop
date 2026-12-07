import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getRelatedBlogs } from '../features/blogs/services/blog.service.ts';

describe('blog.service getRelatedBlogs (Regression R1)', () => {
  it('sends currentId query parameter instead of exclude to match BE QueryRelatedBlogDto', async () => {
    const originalFetch = globalThis.fetch;
    let capturedUrl = '';

    globalThis.fetch = (async (input: string | URL | Request) => {
      capturedUrl = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      return new Response(JSON.stringify({ success: true, data: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    try {
      await getRelatedBlogs('tin-tuc', '665f1a2b3c4d5e6f7a8b9c0d');
    } finally {
      globalThis.fetch = originalFetch;
    }

    const parsed = new URL(capturedUrl);
    assert.equal(parsed.pathname, '/api/v1/blogs/related');
    assert.equal(parsed.searchParams.get('category'), 'tin-tuc');
    assert.equal(parsed.searchParams.get('currentId'), '665f1a2b3c4d5e6f7a8b9c0d');
    assert.equal(parsed.searchParams.get('exclude'), null);
  });
});
