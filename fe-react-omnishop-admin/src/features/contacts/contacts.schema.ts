import { z } from 'zod';

export const CONTACT_STATUSES = [
  'Chưa xử lý',
  'Đang xử lý',
  'Đã xử lý',
  'Đã hủy',
] as const;

export const updateContactSchema = z.object({
  status: z.string().min(1, 'Vui lòng chọn trạng thái xử lý'),
  notes: z.string().optional(),
});

export type UpdateContactFormValues = z.infer<typeof updateContactSchema>;
