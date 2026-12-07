import { z } from 'zod';

export const branchFormSchema = z.object({
  name: z.string().trim().min(2, 'Tên chi nhánh tối thiểu 2 ký tự'),
  address: z.string().trim().min(5, 'Địa chỉ tối thiểu 5 ký tự'),
  phone: z
    .string()
    .trim()
    .min(9, 'Số điện thoại không hợp lệ')
    .max(15, 'Số điện thoại tối đa 15 ký tự'),
  managerName: z.string().optional(),
  isActive: z.boolean(),
});

export type BranchFormValues = z.infer<typeof branchFormSchema>;
