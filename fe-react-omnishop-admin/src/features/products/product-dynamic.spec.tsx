import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { useFieldArray, useForm } from 'react-hook-form';
import { describe, expect, it } from 'vitest';
import type { Category } from '@/types';
import { ProductSpecsEditorComponent } from './components/ProductSpecsEditorComponent';
import { ProductVariantsManagerComponent } from './components/ProductVariantsManagerComponent';
import { productFormSchema, type ProductFormValues } from './product.schema';

const CATEGORIES: Category[] = [
  {
    _id: 'cat-phone',
    name: 'Điện thoại',
    variantAttributes: ['Màu sắc', 'RAM', 'ROM'],
    specTemplates: ['Màn hình', 'Pin'],
  },
  {
    _id: 'cat-fashion',
    name: 'Thời trang',
    variantAttributes: ['Màu', 'Size'],
    specTemplates: ['Chất liệu', 'Xuất xứ'],
  },
];

function DynamicProductTestHarness() {
  const [catId, setCatId] = useState('cat-phone');
  const form = useForm<ProductFormValues>({
    defaultValues: {
      name: 'Sản phẩm test',
      category: 'cat-phone',
      brand: 'TestBrand',
      video: '',
      isUsed: false,
      discountDMember: 1,
      tradeInBonus: 0,
      description: '',
      specs: [],
      variants: [
        {
          color: '',
          ram: '',
          rom: '',
          attributes: {},
          importPrice: 0,
          price: 100000,
          sku: 'SKU-1',
          variantImage: '',
          inventory: [],
        },
      ],
    },
  });

  const variantFieldArray = useFieldArray({
    control: form.control,
    name: 'variants',
  });

  const selectedCategory = CATEGORIES.find((c) => c._id === catId);

  return (
    <div>
      <select
        aria-label="Chọn danh mục"
        value={catId}
        onChange={(e) => {
          setCatId(e.target.value);
          form.setValue('category', e.target.value);
        }}
      >
        {CATEGORIES.map((c) => (
          <option key={c._id} value={c._id}>
            {c.name}
          </option>
        ))}
      </select>

      <ProductVariantsManagerComponent
        form={form}
        variantFieldArray={variantFieldArray}
        createEmptyVariant={() => ({
          color: '',
          ram: '',
          rom: '',
          attributes: {},
          importPrice: 0,
          price: 0,
          sku: '',
          variantImage: '',
          inventory: [],
        })}
        branches={[]}
        variantAttributes={selectedCategory?.variantAttributes}
        onSelectVariantFile={() => undefined}
      />

      <ProductSpecsEditorComponent
        form={form}
        specTemplates={selectedCategory?.specTemplates}
      />
    </div>
  );
}

describe('Dynamic Product Variants & Specs (Spec-locked)', () => {
  it('cập nhật field biến thể và thông số động khi đổi Category', () => {
    render(<DynamicProductTestHarness />);

    expect(screen.getByLabelText('Màu sắc')).toBeInTheDocument();
    expect(screen.getByLabelText('RAM')).toBeInTheDocument();
    expect(screen.getByLabelText('ROM')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Chọn danh mục'), {
      target: { value: 'cat-fashion' },
    });

    expect(screen.getByLabelText('Màu')).toBeInTheDocument();
    expect(screen.getByLabelText('Size')).toBeInTheDocument();
    expect(screen.queryByLabelText('RAM')).not.toBeInTheDocument();
    expect(screen.getByDisplayValue('Chất liệu')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Xuất xứ')).toBeInTheDocument();
  });

  it('chấp nhận sản phẩm thời trang/mỹ phẩm không có ram/rom trong schema', () => {
    const parsed = productFormSchema.safeParse({
      name: 'Serum Vitamin C',
      category: 'cat-cosmetic',
      brand: 'LaRoche',
      variants: [
        {
          sku: 'SERUM-30ML',
          price: 450000,
          attributes: { 'Dung tích': '30ml', 'Mùi hương': 'Cam' },
        },
      ],
      specs: [{ label: 'Xuất xứ', value: 'Pháp' }],
    });

    expect(parsed.success).toBe(true);
  });

  it('đồng bộ attributes khi sửa input fallback color/ram/rom của danh mục không có variantAttributes', () => {
    function LegacyVariantHarness() {
      const form = useForm<ProductFormValues>({
        defaultValues: {
          name: 'Sản phẩm cũ',
          category: 'cat-legacy',
          brand: 'Brand',
          video: '',
          isUsed: false,
          discountDMember: 1,
          tradeInBonus: 0,
          description: '',
          specs: [],
          variants: [
            {
              color: 'Đen',
              ram: '8GB',
              rom: '256GB',
              attributes: { 'Màu sắc': 'Đen', RAM: '8GB', ROM: '256GB' },
              importPrice: 0,
              price: 100000,
              sku: 'SKU-OLD',
              variantImage: '',
              inventory: [],
            },
          ],
        },
      });
      const variantFieldArray = useFieldArray({ control: form.control, name: 'variants' });
      const attrs = form.watch('variants.0.attributes');
      return (
        <div>
          <ProductVariantsManagerComponent
            form={form}
            variantFieldArray={variantFieldArray}
            createEmptyVariant={() => ({
              color: '',
              ram: '',
              rom: '',
              attributes: {},
              importPrice: 0,
              price: 0,
              sku: '',
              variantImage: '',
              inventory: [],
            })}
            branches={[]}
            onSelectVariantFile={() => undefined}
          />
          <output data-testid="attrs-json">{JSON.stringify(attrs)}</output>
        </div>
      );
    }

    render(<LegacyVariantHarness />);
    fireEvent.change(screen.getByPlaceholderText('8GB'), { target: { value: '16GB' } });
    expect(JSON.parse(screen.getByTestId('attrs-json').textContent || '{}')).toEqual({
      'Màu sắc': 'Đen',
      RAM: '16GB',
      ROM: '256GB',
    });
  });
});
