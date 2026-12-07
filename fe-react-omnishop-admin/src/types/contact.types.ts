import type { User } from './auth.types';

export type ContactSubject =
  | 'Tư vấn mua hàng'
  | 'Khiếu nại dịch vụ'
  | 'Hỗ trợ kỹ thuật'
  | 'Bảo hành sản phẩm'
  | 'Thu cũ đổi mới'
  | 'Khác';

export type ContactStatus =
  | 'Chưa xử lý'
  | 'Đang xử lý'
  | 'Đã xử lý'
  | 'Đã hủy';

export interface Contact {
  _id: string;
  id?: string;
  fullName: string;
  email: string;
  phone: string;
  subject: ContactSubject | string;
  message: string;
  status: ContactStatus | string;
  notes?: string;
  processedBy?: string | User | null;
  createdAt?: string;
  updatedAt?: string;
}
