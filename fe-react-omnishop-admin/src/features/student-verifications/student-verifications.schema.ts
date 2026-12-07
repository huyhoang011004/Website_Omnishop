import { z } from 'zod';
import type { VerifyStudentPayload } from './student-verifications.types';

export const verifyStudentSchema = z
  .object({
    status: z.enum(['Đã xác thực', 'Bị từ chối']),
    studentIdCard: z.string().optional(),
    schoolName: z.string().optional(),
    rejectedReason: z.string().optional(),
  })
  .superRefine((val, ctx) => {
    if (val.status === 'Đã xác thực') {
      if (!val.studentIdCard?.trim()) {
        ctx.addIssue({
          code: 'custom',
          path: ['studentIdCard'],
          message: 'Vui lòng nhập mã số sinh viên',
        });
      }
      if (!val.schoolName?.trim()) {
        ctx.addIssue({
          code: 'custom',
          path: ['schoolName'],
          message: 'Vui lòng nhập tên trường đại học',
        });
      }
    } else if (!val.rejectedReason?.trim()) {
      ctx.addIssue({
        code: 'custom',
        path: ['rejectedReason'],
        message: 'Vui lòng nhập lý do từ chối hồ sơ',
      });
    }
  });

export type VerifyStudentFormValues = z.infer<typeof verifyStudentSchema>;

export function toVerifyStudentPayload(
  values: VerifyStudentFormValues,
): VerifyStudentPayload {
  if (values.status === 'Đã xác thực') {
    return {
      status: 'Đã xác thực',
      schoolName: values.schoolName?.trim(),
      studentIdCard: values.studentIdCard?.trim(),
    };
  }
  return {
    status: 'Bị từ chối',
    rejectedReason: values.rejectedReason?.trim(),
  };
}
