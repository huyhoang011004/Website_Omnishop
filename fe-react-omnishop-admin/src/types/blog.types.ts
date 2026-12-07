import type { User } from './auth.types';
import type { Product } from './product.types';

export type BlogCategory =
  | 'Công nghệ'
  | 'Đánh giá'
  | 'Khuyến mãi'
  | 'Tư vấn'
  | 'Tin mới';

export type BlogStatus = 'Lưu nháp' | 'Đã xuất bản';

export interface Blog {
  _id: string;
  id?: string;
  title: string;
  slug?: string;
  content: string;
  summary: string;
  author: string | User;
  category: BlogCategory | string;
  featuredImage: string;
  relatedProducts?: Array<string | Product>;
  status: BlogStatus | string;
  views?: number;
  tags?: string[];
  metaTitle?: string;
  metaDescription?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}
