import { z } from 'zod';
import type { BannerPayload } from './banner.types';

export const BANNER_POSITIONS = [
  'carousel',
  'right',
  'horizontal',
  'grid',
  'customer_gallery',
  'partner_logos',
] as const;

export const bannerSchema = z.object({
  title: z.string().trim().min(1, 'Vui lòng nhập tiêu đề banner'),
  imageUrl: z.string().trim().min(1, 'Vui lòng upload ảnh banner!'),
  link: z.string().trim().default('/'),
  position: z.enum(BANNER_POSITIONS),
  isActive: z.boolean().default(true),
  order: z.coerce
    .number({ error: 'Thứ tự hiển thị phải là số' })
    .int('Thứ tự hiển thị phải là số nguyên')
    .min(1, 'Thứ tự hiển thị tối thiểu là 1')
    .default(1),
});

export type BannerFormInput = z.input<typeof bannerSchema>;
export type BannerFormValues = z.output<typeof bannerSchema>;

export function toBannerPayload(values: BannerFormValues): BannerPayload {
  return {
    title: values.title,
    imageUrl: values.imageUrl,
    link: values.link || '/',
    position: values.position,
    isActive: values.isActive,
    order: values.order,
  };
}
