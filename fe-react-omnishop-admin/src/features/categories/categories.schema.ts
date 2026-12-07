import { z } from 'zod';

export const categoryFormSchema = z.object({
  name: z.string().trim().min(1, 'Tên danh mục không được để trống'),
  description: z.string().optional(),
  image: z.string().optional(),
  parentCategory: z.string().nullable(),
  brandsText: z.string().optional(),
  variantAttributesText: z.string().optional(),
  specTemplatesText: z.string().optional(),
  iconName: z.string().optional(),
  seoTitle: z.string().optional(),
  seoContent: z.string().optional(),
  faqs: z
    .array(
      z.object({
        question: z.string().trim(),
        answer: z.string().trim(),
      }),
    )
    .optional(),
  displayOrder: z.number().int().min(0, 'Thứ tự phải >= 0'),
  isActive: z.boolean(),
});

export type CategoryFormValues = z.infer<typeof categoryFormSchema>;
