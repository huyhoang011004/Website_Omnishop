import { describe, expect, it } from 'vitest';
import { productFormSchema } from './product.schema';

const VALID_PRODUCT = {
  name: 'iPhone 16 Pro Max',
  category: 'cat-phone-01',
  brand: 'Apple',
  video: '',
  isUsed: false,
  discountDMember: 1,
  tradeInBonus: 0,
  description: 'Flagship Apple 2024',
  variants: [
    {
      color: 'Titan Tự Nhiên',
      ram: '8GB',
      rom: '256GB',
      importPrice: 28000000,
      price: 34990000,
      salePrice: 32990000,
      sku: 'IP16PM-256-TN',
      variantImage: '',
      inventory: [{ branch: 'branch-01', stock: 10 }],
    },
  ],
};

describe('productFormSchema (Spec-locked)', () => {
  it('accepts valid product payload with integer VND prices and non-empty SKU', () => {
    const parsed = productFormSchema.safeParse(VALID_PRODUCT);
    expect(parsed.success).toBe(true);
  });

  it('rejects empty name, brand, or category', () => {
    const res = productFormSchema.safeParse({
      ...VALID_PRODUCT,
      name: '   ',
      brand: '',
      category: '',
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      const paths = res.error.issues.map((i) => i.path[0]);
      expect(paths).toContain('name');
      expect(paths).toContain('brand');
      expect(paths).toContain('category');
    }
  });

  it('rejects negative or non-integer price', () => {
    const negative = productFormSchema.safeParse({
      ...VALID_PRODUCT,
      variants: [{ ...VALID_PRODUCT.variants[0], price: -1000 }],
    });
    expect(negative.success).toBe(false);

    const decimal = productFormSchema.safeParse({
      ...VALID_PRODUCT,
      variants: [{ ...VALID_PRODUCT.variants[0], price: 1000.5 }],
    });
    expect(decimal.success).toBe(false);
  });

  it('rejects empty SKU', () => {
    const res = productFormSchema.safeParse({
      ...VALID_PRODUCT,
      variants: [{ ...VALID_PRODUCT.variants[0], sku: '   ' }],
    });
    expect(res.success).toBe(false);
  });

  it('rejects salePrice greater than price', () => {
    const res = productFormSchema.safeParse({
      ...VALID_PRODUCT,
      variants: [
        {
          ...VALID_PRODUCT.variants[0],
          price: 20000000,
          salePrice: 25000000,
        },
      ],
    });
    expect(res.success).toBe(false);
  });
});
