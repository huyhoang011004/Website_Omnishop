import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  filterByBrand,
  filterByCategory,
  filterByKeywords,
  filterByPrice,
  matchBrandFromMessage,
  matchCategoryFromMessage,
} from '../features/chatbot/server/chatbot-matcher.ts';
import type { Category, Product } from '../types/product.d.ts';

const MOCK_CATEGORIES: Category[] = [
  { _id: 'c1', name: 'Chăm sóc da', slug: 'cham-soc-da' },
  { _id: 'c2', name: 'Áo thun', slug: 'ao-thun' },
  { _id: 'c3', name: 'Son môi', slug: 'son-moi' },
];

const MOCK_PRODUCTS: Product[] = [
  {
    _id: 'p1',
    name: 'Kem chống nắng Anthelios SPF50+',
    brand: 'La Roche-Posay',
    category: { _id: 'c1', name: 'Chăm sóc da', slug: 'cham-soc-da' },
    images: [],
    variants: [{ price: 450000, salePrice: 390000 }],
    specs: [{ label: 'Loại da', value: 'Da dầu nhạy cảm' }],
  },
  {
    _id: 'p2',
    name: 'Áo thun Cotton Oversize',
    brand: 'Coolmate',
    category: { _id: 'c2', name: 'Áo thun', slug: 'ao-thun' },
    images: [],
    variants: [{ attributes: { Màu: 'Đen', Size: 'L' }, price: 249000 }],
    specs: [{ label: 'Chất liệu', value: '100% Cotton' }],
  },
  {
    _id: 'p3',
    name: 'Son kem lì Velvet Lip Tint',
    brand: '3CE',
    category: { _id: 'c3', name: 'Son môi', slug: 'son-moi' },
    images: [],
    variants: [{ price: 350000 }],
  },
];

describe('Generic Chatbot Matcher (Cosmetics & Fashion)', () => {
  it('matches category dynamically from DB categories', () => {
    const cat = matchCategoryFromMessage('Mình muốn tìm áo thun cotton', MOCK_CATEGORIES);
    assert.equal(cat?._id, 'c2');
    const filtered = filterByCategory(MOCK_PRODUCTS, cat!);
    assert.equal(filtered.length, 1);
    assert.equal(filtered[0]._id, 'p2');
  });

  it('matches brand dynamically from catalog products', () => {
    const brand = matchBrandFromMessage('Có sản phẩm của La Roche-Posay không?', MOCK_PRODUCTS);
    assert.equal(brand, 'La Roche-Posay');
    const filtered = filterByBrand(MOCK_PRODUCTS, brand!);
    assert.equal(filtered.length, 1);
    assert.equal(filtered[0]._id, 'p1');
  });

  it('filters by price and specs keywords for cosmetics/fashion', () => {
    const under300k = filterByPrice(MOCK_PRODUCTS, null, 300000);
    assert.equal(under300k.length, 1);
    assert.equal(under300k[0]._id, 'p2');

    const bySpec = filterByKeywords(MOCK_PRODUCTS, 'tìm sản phẩm cho da dầu');
    assert.equal(bySpec.length, 1);
    assert.equal(bySpec[0]._id, 'p1');
  });
});
