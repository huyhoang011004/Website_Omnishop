import { z } from 'zod';

export const homeSectionSchema = z.object({
  title: z.string().trim().min(1, 'Vui lòng nhập tiêu đề block').max(120),
  subtitle: z.string().trim().max(200),
  category: z.string().nullable().optional(),
  brandFilterText: z.string().trim(),
  themeColor: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Màu chủ đề phải là hex 6 ký tự (VD: #be1e2d)'),
  limit: z.coerce.number().int().min(1).max(50),
  order: z.coerce.number().int().min(0),
  isActive: z.boolean(),
});

export type HomeSectionFormValues = z.infer<typeof homeSectionSchema>;
