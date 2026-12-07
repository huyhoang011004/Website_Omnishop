import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getPublicSettings } from '../features/settings/services/settings.service.ts';
import { filterProductsForSection } from '../features/home/utils/section-products.ts';
import type { Category, Product } from '../types/product.d.ts';

describe('White-Label Regressions (R1 & R5)', () => {
  it('R1: resolves relative logoUrl and faviconUrl from StoreSettings while keeping empty values empty', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          success: true,
          data: {
            storeName: 'Aurora Boutique',
            logoUrl: '/uploads/settings/logo-123.png',
            faviconUrl: '/uploads/settings/fav-123.ico',
            primaryColor: '#112233',
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )) as typeof fetch;

    try {
      const settings = await getPublicSettings();
      assert.equal(settings.storeName, 'Aurora Boutique');
      assert.equal(settings.logoUrl, 'http://localhost:5000/uploads/settings/logo-123.png');
      assert.equal(settings.faviconUrl, 'http://localhost:5000/uploads/settings/fav-123.ico');
      assert.equal(settings.primaryColor, '#112233');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it('R1: preserves absolute logoUrl and sanitizes unsafe CSS primaryColor', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          success: true,
          data: {
            logoUrl: 'https://cdn.example.com/logo.png',
            faviconUrl: '',
            primaryColor: 'red; background-image: url(evil)',
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )) as typeof fetch;

    try {
      const settings = await getPublicSettings();
      assert.equal(settings.logoUrl, 'https://cdn.example.com/logo.png');
      assert.equal(settings.faviconUrl, '');
      assert.equal(settings.primaryColor, '#be1e2d');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it('R5: filterProductsForSection includes products from descendant child categories', () => {
    const categories: Category[] = [
      {
        _id: 'parent-fashion',
        name: 'Thời trang',
        slug: 'thoi-trang',
        children: [
          { _id: 'child-shirt', name: 'Áo thun', slug: 'ao-thun' },
        ],
      },
      {
        _id: 'grandchild-polo',
        name: 'Áo Polo',
        slug: 'ao-polo',
        parentCategory: { _id: 'child-shirt', name: 'Áo thun', slug: 'ao-thun' },
      },
    ];

    const products: Product[] = [
      { _id: 'p1', name: 'Áo thun basic', brand: 'Coolmate', category: 'child-shirt', images: [] },
      { _id: 'p2', name: 'Áo polo piqué', brand: 'Coolmate', category: 'grandchild-polo', images: [] },
      { _id: 'p3', name: 'Kem dưỡng ẩm', brand: 'La Roche-Posay', category: 'cosmetics', images: [] },
    ];

    const result = filterProductsForSection(
      products,
      {
        _id: 'sec1',
        title: 'Thời trang nổi bật',
        category: 'parent-fashion',
        brandFilter: ['coolmate'],
        themeColor: 'red',
        limit: 10,
        order: 1,
        isActive: true,
      },
      categories,
    );

    assert.deepEqual(
      result.map((p) => p._id),
      ['p1', 'p2'],
    );
  });
});
