import { z } from 'zod';

const optionalNonNegativeInt = z.preprocess(
  (val) => (val === '' || val === null || val === undefined ? undefined : val),
  z.coerce
    .number({ message: 'Giá trị phải là số' })
    .int('Giá trị phải là số nguyên')
    .min(0, 'Giá trị không được âm')
    .optional(),
);

export const variantInventorySchema = z.object({
  branch: z.string().min(1),
  stock: z.coerce
    .number({ message: 'Tồn kho phải là số' })
    .int('Tồn kho phải là số nguyên')
    .min(0, 'Tồn kho không được âm'),
});

export const productSpecSchema = z.object({
  label: z.string().trim().min(1, 'Vui lòng nhập tên thông số'),
  value: z.string().trim().default(''),
});

export const productVariantSchema = z
  .object({
    color: z.string().trim().optional().default(''),
    ram: z.string().trim().optional().default(''),
    rom: z.string().trim().optional().default(''),
    attributes: z.record(z.string(), z.string()).optional().default({}),
    importPrice: z.coerce
      .number({ message: 'Giá nhập phải là số' })
      .int('Giá nhập phải là số nguyên')
      .min(0, 'Giá nhập không được âm')
      .default(0),
    price: z.coerce
      .number({ message: 'Giá bán phải là số' })
      .int('Giá bán phải là số nguyên')
      .min(0, 'Giá bán không được âm'),
    salePrice: optionalNonNegativeInt,
    sku: z.string().trim().min(1, 'Mã SKU không được để trống'),
    variantImage: z.string().trim().optional().default(''),
    inventory: z.array(variantInventorySchema).default([]),
  })
  .refine(
    (v) => v.salePrice === undefined || v.salePrice <= v.price,
    {
      message: 'Giá khuyến mãi không được lớn hơn giá gốc',
      path: ['salePrice'],
    },
  );

export const productFormSchema = z.object({
  name: z.string().trim().min(1, 'Vui lòng nhập tên sản phẩm'),
  category: z.string().trim().min(1, 'Vui lòng chọn danh mục'),
  brand: z.string().trim().min(1, 'Vui lòng nhập thương hiệu'),
  video: z.string().trim().optional().default(''),
  isUsed: z.boolean().default(false),
  discountDMember: z.coerce
    .number({ message: 'Ưu đãi phải là số' })
    .int('Ưu đãi phải là số nguyên')
    .min(0, 'Ưu đãi không được âm')
    .max(100, 'Ưu đãi tối đa 100%')
    .default(1),
  tradeInBonus: z.coerce
    .number({ message: 'Trợ giá phải là số' })
    .int('Trợ giá phải là số nguyên')
    .min(0, 'Trợ giá không được âm')
    .default(0),
  description: z.string().trim().optional().default(''),
  specs: z.array(productSpecSchema).optional().default([]),
  variants: z
    .array(productVariantSchema)
    .min(1, 'Sản phẩm phải có ít nhất 1 phiên bản'),
});

export type ProductFormValues = z.infer<typeof productFormSchema>;
export type ProductVariantValues = z.infer<typeof productVariantSchema>;
