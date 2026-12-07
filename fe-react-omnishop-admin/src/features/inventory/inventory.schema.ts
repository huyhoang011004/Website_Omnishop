import { z } from 'zod';

export const updateStockSchema = z.object({
  newStock: z.coerce
    .number({ error: 'Số lượng tồn kho phải là số' })
    .int('Số lượng tồn kho phải là số nguyên')
    .min(0, 'Số lượng tồn kho không được nhỏ hơn 0')
    .max(99999, 'Số lượng tồn kho tối đa 99.999'),
});

export type UpdateStockFormValues = z.infer<typeof updateStockSchema>;

export const createReceiptSchema = z.object({
  quantity: z.coerce
    .number({ error: 'Số lượng nhập kho phải là số' })
    .int('Số lượng nhập kho phải là số nguyên')
    .min(1, 'Số lượng nhập kho phải lớn hơn 0')
    .max(99999, 'Số lượng nhập kho tối đa 99.999'),
  notes: z
    .string()
    .trim()
    .max(500, 'Ghi chú tối đa 500 ký tự')
    .optional()
    .default(''),
});

export type CreateReceiptFormValues = z.infer<typeof createReceiptSchema>;

export const thresholdSchema = z.object({
  threshold: z.coerce
    .number({ error: 'Ngưỡng cảnh báo phải là số' })
    .int('Ngưỡng cảnh báo phải là số nguyên')
    .min(0, 'Ngưỡng cảnh báo không được nhỏ hơn 0')
    .max(500, 'Ngưỡng cảnh báo tối đa 500'),
});

export type ThresholdFormValues = z.infer<typeof thresholdSchema>;
