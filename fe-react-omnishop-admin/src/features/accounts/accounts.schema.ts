import { z } from 'zod';

const VN_PHONE_REGEX = /^(0|\+84)(3|5|7|8|9)[0-9]{8}$/;

export const createAccountSchema = z.object({
  name: z.string().trim().min(2, 'Họ và tên tối thiểu 2 ký tự'),
  phone: z
    .string()
    .trim()
    .regex(VN_PHONE_REGEX, 'Số điện thoại Việt Nam không hợp lệ'),
  role: z.enum(['user', 'staff', 'branch_manager', 'admin']),
  email: z.string().trim().email('Địa chỉ email không hợp lệ'),
  password: z.string().min(6, 'Mật khẩu tối thiểu 6 ký tự'),
});

export type CreateAccountFormValues = z.infer<typeof createAccountSchema>;

export const editAccountSchema = z.object({
  name: z.string().trim().min(2, 'Họ và tên tối thiểu 2 ký tự'),
  phone: z
    .string()
    .trim()
    .regex(VN_PHONE_REGEX, 'Số điện thoại Việt Nam không hợp lệ'),
  role: z.enum(['user', 'staff', 'branch_manager', 'admin']),
  email: z.string().trim().email('Địa chỉ email không hợp lệ'),
  address: z.string().optional(),
  isDeleted: z.boolean(),
});

export type EditAccountFormValues = z.infer<typeof editAccountSchema>;
