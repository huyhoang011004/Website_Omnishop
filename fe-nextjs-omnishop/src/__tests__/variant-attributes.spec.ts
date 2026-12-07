import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  findMatchingVariantIndex,
  formatVariantLabel,
  getProductSpecsList,
  getVariantAttributeGroups,
  getVariantAttributes,
} from '../features/products/utils/variant-attributes.ts';
import type { Product, ProductVariant } from '../types/product.d.ts';

describe('Dynamic Variant Attributes & Specs (Spec-locked)', () => {
  it('supports fashion product variants with { Màu, Size }', () => {
    const shirtVariants: ProductVariant[] = [
      { attributes: { Màu: 'Đen', Size: 'M' }, price: 299000 },
      { attributes: { Màu: 'Đen', Size: 'L' }, price: 299000 },
      { attributes: { Màu: 'Trắng', Size: 'L' }, price: 319000 },
    ];

    const groups = getVariantAttributeGroups(shirtVariants, ['Màu', 'Size']);
    assert.deepEqual(groups, [
      { key: 'Màu', values: ['Đen', 'Trắng'] },
      { key: 'Size', values: ['M', 'L'] },
    ]);

    const idx = findMatchingVariantIndex(
      shirtVariants,
      { Màu: 'Đen', Size: 'M' },
      'Size',
      'L',
    );
    assert.equal(idx, 1);
    assert.equal(formatVariantLabel(shirtVariants[idx]), 'Đen - L');
  });

  it('falls back to legacy phone variants (color, ram, rom)', () => {
    const phoneVariants: ProductVariant[] = [
      { color: 'Titan Đen', ram: '8GB', rom: '256GB', price: 28990000 },
      { color: 'Titan Tự Nhiên', ram: '8GB', rom: '512GB', price: 34990000 },
    ];

    assert.deepEqual(getVariantAttributes(phoneVariants[0]), {
      'Màu sắc': 'Titan Đen',
      'Cấu hình': '8GB/256GB',
    });

    const groups = getVariantAttributeGroups(phoneVariants);
    assert.deepEqual(groups, [
      { key: 'Màu sắc', values: ['Titan Đen', 'Titan Tự Nhiên'] },
      { key: 'Cấu hình', values: ['8GB/256GB', '8GB/512GB'] },
    ]);

    assert.equal(formatVariantLabel(phoneVariants[1]), 'Titan Tự Nhiên - 8GB/512GB');
  });

  it('renders dynamic product.specs without hardcoded RAM/ROM rows', () => {
    const cosmeticProduct: Product = {
      _id: 'p1',
      name: 'Kem chống nắng SPF50+',
      images: [],
      category: { _id: 'c1', name: 'Mỹ phẩm' },
      brand: 'La Roche-Posay',
      specs: [
        { label: 'Dung tích', value: '50ml' },
        { label: 'Loại da', value: 'Da dầu, hỗn hợp' },
      ],
    };

    const rows = getProductSpecsList(cosmeticProduct);
    assert.deepEqual(rows, [
      { label: 'Thương hiệu', value: 'La Roche-Posay' },
      { label: 'Danh mục', value: 'Mỹ phẩm' },
      { label: 'Dung tích', value: '50ml' },
      { label: 'Loại da', value: 'Da dầu, hỗn hợp' },
    ]);
  });
});
