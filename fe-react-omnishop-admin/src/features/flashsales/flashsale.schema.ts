import { z } from 'zod';
import { parseVnDateTimeLocal, toVnDateInputValue } from '@/lib/vn-date';
import type { FlashSalePayload } from './flashsale.types';

export function parseTimeSlots(text: string): number[] {
  return text
    .split(',')
    .map((s) => Number.parseInt(s.trim(), 10))
    .filter((s) => !Number.isNaN(s) && s >= 0 && s <= 23);
}

export function toVnDateTimeLocalValue(
  dateInput: string | Date | undefined | null,
): string {
  const datePart = toVnDateInputValue(dateInput);
  if (!datePart || !dateInput) return '';
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '';

  const timePart = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);

  return `${datePart}T${timePart}`;
}

export const flashSaleProductSchema = z.object({
  product: z.string().min(1),
  name: z.string().min(1),
  originalPrice: z.coerce.number().nonnegative().default(0),
  flashSalePrice: z.coerce
    .number({ error: 'Giá Flash Sale phải là số' })
    .nonnegative('Giá Flash Sale không được âm'),
  flashSaleStock: z.coerce
    .number({ error: 'Số lượng sale phải là số' })
    .int('Số lượng sale phải là số nguyên')
    .min(1, 'Số lượng sale tối thiểu là 1'),
  userLimit: z.coerce
    .number({ error: 'Giới hạn/User phải là số' })
    .int('Giới hạn/User phải là số nguyên')
    .min(1, 'Giới hạn/User tối thiểu là 1'),
});

export const flashSaleSchema = z
  .object({
    name: z.string().trim().min(1, 'Vui lòng nhập tên chiến dịch Flash Sale'),
    startDate: z.string().min(1, 'Vui lòng chọn thời gian bắt đầu'),
    endDate: z.string().min(1, 'Vui lòng chọn thời gian kết thúc'),
    timeSlotsText: z.string().trim().min(1, 'Vui lòng nhập các khung giờ'),
    duration: z.coerce
      .number({ error: 'Thời lượng phải là số' })
      .int('Thời lượng phải là số nguyên')
      .min(1, 'Thời lượng tối thiểu 1 phút'),
    isActive: z.boolean().default(true),
    products: z
      .array(flashSaleProductSchema)
      .min(1, 'Vui lòng thêm ít nhất một sản phẩm tham gia Flash Sale!'),
  })
  .superRefine((data, ctx) => {
    const start = parseVnDateTimeLocal(data.startDate);
    const end = parseVnDateTimeLocal(data.endDate);
    if (Number.isNaN(start.getTime())) {
      ctx.addIssue({
        code: 'custom',
        path: ['startDate'],
        message: 'Thời gian bắt đầu không hợp lệ',
      });
    }
    if (Number.isNaN(end.getTime())) {
      ctx.addIssue({
        code: 'custom',
        path: ['endDate'],
        message: 'Thời gian kết thúc không hợp lệ',
      });
    }
    if (
      !Number.isNaN(start.getTime()) &&
      !Number.isNaN(end.getTime()) &&
      end.getTime() <= start.getTime()
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['endDate'],
        message: 'Thời gian kết thúc phải sau thời gian bắt đầu',
      });
    }

    if (parseTimeSlots(data.timeSlotsText).length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['timeSlotsText'],
        message: 'Vui lòng nhập ít nhất một khung giờ hợp lệ (0-23)',
      });
    }

    const hasOverpriced = data.products.some(
      (p) => p.originalPrice > 0 && p.flashSalePrice > p.originalPrice,
    );
    if (hasOverpriced) {
      ctx.addIssue({
        code: 'custom',
        path: ['products'],
        message:
          'Có sản phẩm có giá Flash Sale cao hơn giá gốc. Vui lòng kiểm tra lại!',
      });
    }
  });

export type FlashSaleFormInput = z.input<typeof flashSaleSchema>;
export type FlashSaleFormValues = z.output<typeof flashSaleSchema>;

export function toFlashSalePayload(values: FlashSaleFormValues): FlashSalePayload {
  return {
    name: values.name,
    startDate: parseVnDateTimeLocal(values.startDate).toISOString(),
    endDate: parseVnDateTimeLocal(values.endDate).toISOString(),
    timeSlots: parseTimeSlots(values.timeSlotsText),
    duration: values.duration,
    isActive: values.isActive,
    products: values.products.map((p) => ({
      product: p.product,
      flashSalePrice: p.flashSalePrice,
      flashSaleStock: p.flashSaleStock,
      userLimit: p.userLimit,
    })),
  };
}
