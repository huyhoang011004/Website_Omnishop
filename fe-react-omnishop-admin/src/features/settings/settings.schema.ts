import { z } from 'zod';

const SAFE_IMAGE_URL_REGEX = /^(https?:\/\/\S+|\/uploads\/\S+)?$/;

export const storeSettingsSchema = z.object({
  storeName: z.string().trim().min(1, 'Vui lòng nhập tên cửa hàng').max(120),
  tagline: z.string().trim().max(200),
  logoUrl: z
    .string()
    .trim()
    .max(500)
    .regex(SAFE_IMAGE_URL_REGEX, 'URL logo phải bắt đầu bằng http(s):// hoặc /uploads/'),
  faviconUrl: z
    .string()
    .trim()
    .max(500)
    .regex(SAFE_IMAGE_URL_REGEX, 'URL favicon phải bắt đầu bằng http(s):// hoặc /uploads/'),
  primaryColor: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Mã màu hex phải có 6 ký tự (VD: #be1e2d)'),
  hotline: z.string().trim().max(40),
  supportEmail: z
    .string()
    .trim()
    .refine((val) => val === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), {
      message: 'Email hỗ trợ không hợp lệ',
    }),
  seoTitle: z.string().trim().max(160),
  seoDescription: z.string().trim().max(320),
  freeShippingThreshold: z.coerce.number().min(0, 'Ngưỡng miễn phí ship phải >= 0'),
  defaultShippingFee: z.coerce.number().min(0, 'Phí ship mặc định phải >= 0'),
  multiBranchEnabled: z.boolean(),
  defaultBranchId: z.string().nullable().optional(),
  enableTradeIn: z.boolean(),
  enableStudentVerification: z.boolean(),
  enableFlashSale: z.boolean(),
  enableChatbot: z.boolean(),
});

export type StoreSettingsFormValues = z.infer<typeof storeSettingsSchema>;
