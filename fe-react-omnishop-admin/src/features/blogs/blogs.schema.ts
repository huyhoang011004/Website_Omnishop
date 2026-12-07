import { z } from 'zod';
import type { BlogMutationPayload } from './blogs.types';

export const BLOG_CATEGORIES = [
  'Công nghệ',
  'Đánh giá',
  'Khuyến mãi',
  'Tư vấn',
  'Tin mới',
] as const;

export const BLOG_STATUSES = ['Lưu nháp', 'Đã xuất bản'] as const;

export const blogFormSchema = z.object({
  title: z.string().trim().min(1, 'Vui lòng nhập tiêu đề bài viết'),
  category: z.string().min(1, 'Vui lòng chọn chuyên mục'),
  summary: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập mô tả ngắn')
    .max(300, 'Mô tả ngắn tối đa 300 ký tự'),
  featuredImage: z.string().trim().optional(),
  content: z.string().trim().min(1, 'Vui lòng nhập nội dung bài viết'),
  tags: z.string().optional(),
  status: z.string().min(1, 'Vui lòng chọn trạng thái xuất bản'),
  metaTitle: z.string().optional(),
  metaDescription: z.string().optional(),
});

export type BlogFormValues = z.infer<typeof blogFormSchema>;

export function toBlogMutationPayload(
  values: BlogFormValues,
): BlogMutationPayload {
  const tags = values.tags
    ? values.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
    : [];

  return {
    title: values.title,
    category: values.category,
    summary: values.summary,
    content: values.content,
    featuredImage: values.featuredImage?.trim() || '/auth-image.webp',
    status: values.status,
    tags,
    metaTitle: values.metaTitle?.trim() || undefined,
    metaDescription: values.metaDescription?.trim() || undefined,
  };
}
