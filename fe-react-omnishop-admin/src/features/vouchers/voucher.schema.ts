import { z } from 'zod';
import { parseVnDateEndOfDay, parseVnDateStartOfDay } from '@/lib/vn-date';
import type { VoucherPayload } from './voucher.types';

export const hssvTierSchema = z.object({
  minOrderValue: z.coerce
    .number({ error: 'Giá trị đơn tối thiểu phải là số' })
    .int('Giá trị đơn tối thiểu phải là số nguyên VNĐ')
    .nonnegative('Giá trị đơn tối thiểu không được âm'),
  discountAmount: z.coerce
    .number({ error: 'Số tiền giảm phải là số' })
    .int('Số tiền giảm phải là số nguyên VNĐ')
    .nonnegative('Số tiền giảm không được âm'),
});

export const voucherSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(2, 'Mã voucher tối thiểu 2 ký tự')
      .max(50, 'Mã voucher tối đa 50 ký tự')
      .transform((v) => v.toUpperCase()),
    description: z.string().trim().min(1, 'Vui lòng nhập mô tả voucher'),
    discountType: z.enum(['fixed', 'percentage', 'hssv_tiered']),
    discountValue: z.coerce
      .number({ error: 'Giá trị giảm phải là số' })
      .int('Giá trị giảm phải là số nguyên')
      .nonnegative('Giá trị giảm không được âm')
      .optional()
      .default(0),
    maxDiscount: z.coerce
      .number({ error: 'Giảm tối đa phải là số' })
      .int('Giảm tối đa phải là số nguyên VNĐ')
      .nonnegative('Giảm tối đa không được âm')
      .optional()
      .default(0),
    minOrderAmount: z.coerce
      .number({ error: 'Đơn tối thiểu phải là số' })
      .int('Đơn tối thiểu phải là số nguyên VNĐ')
      .nonnegative('Đơn tối thiểu không được âm')
      .default(0),
    isHSSVOnly: z.boolean().default(false),
    hssvTiers: z.array(hssvTierSchema).default([]),
    usageLimit: z.coerce
      .number({ error: 'Tổng lượt phát hành phải là số' })
      .int('Tổng lượt phát hành phải là số nguyên')
      .min(1, 'Tổng lượt phát hành tối thiểu là 1'),
    maxUsagePerUser: z.coerce
      .number({ error: 'Lượt dùng mỗi khách phải là số' })
      .int('Lượt dùng mỗi khách phải là số nguyên')
      .min(1, 'Lượt dùng mỗi khách tối thiểu là 1')
      .default(1),
    startDate: z.string().min(1, 'Vui lòng chọn ngày bắt đầu'),
    expiryDate: z.string().min(1, 'Vui lòng chọn ngày hết hạn'),
    isActive: z.boolean().default(true),
  })
  .superRefine((data, ctx) => {
    const start = new Date(data.startDate);
    const expiry = new Date(data.expiryDate);
    if (
      !Number.isNaN(start.getTime()) &&
      !Number.isNaN(expiry.getTime()) &&
      expiry.getTime() <= start.getTime()
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['expiryDate'],
        message: 'Ngày hết hạn phải sau ngày bắt đầu',
      });
    }

    if (data.discountType === 'fixed' && (data.discountValue ?? 0) <= 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['discountValue'],
        message: 'Số tiền giảm phải lớn hơn 0',
      });
    }

    if (data.discountType === 'percentage') {
      if ((data.discountValue ?? 0) <= 0 || (data.discountValue ?? 0) > 100) {
        ctx.addIssue({
          code: 'custom',
          path: ['discountValue'],
          message: 'Phần trăm giảm phải từ 1 đến 100',
        });
      }
    }

    if (data.discountType === 'hssv_tiered' && data.hssvTiers.length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['hssvTiers'],
        message: 'Vui lòng cấu hình ít nhất 1 tầng giảm giá thành viên ưu đãi',
      });
    }
  });

export type VoucherFormInput = z.input<typeof voucherSchema>;
export type VoucherFormValues = z.output<typeof voucherSchema>;

export function toVoucherPayload(values: VoucherFormValues): VoucherPayload {
  return {
    code: values.code,
    description: values.description,
    discountType: values.discountType,
    discountValue:
      values.discountType === 'hssv_tiered' ? 0 : values.discountValue,
    maxDiscount:
      values.discountType === 'percentage' ? values.maxDiscount : undefined,
    minOrderAmount: values.minOrderAmount,
    isHSSVOnly:
      values.discountType === 'hssv_tiered' ? true : values.isHSSVOnly,
    hssvTiers:
      values.discountType === 'hssv_tiered' ? values.hssvTiers : undefined,
    startDate: parseVnDateStartOfDay(values.startDate).toISOString(),
    expiryDate: parseVnDateEndOfDay(values.expiryDate).toISOString(),
    usageLimit: values.usageLimit,
    maxUsagePerUser: values.maxUsagePerUser,
    isActive: values.isActive,
  };
}
