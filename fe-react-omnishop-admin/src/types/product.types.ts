import type { User } from './auth.types';

export interface Branch {
  _id: string;
  id?: string;
  name: string;
  address: string;
  phone: string;
  managerName?: string;
  isActive?: boolean;
  location?: {
    type: 'Point';
    coordinates: number[];
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface CategoryFaq {
  question: string;
  answer: string;
}

export interface Category {
  _id: string;
  id?: string;
  name: string;
  slug?: string;
  parentCategory?: string | Category | null;
  ancestors?: Array<string | Category>;
  image?: string;
  description?: string;
  brands?: string[];
  variantAttributes?: string[];
  specTemplates?: string[];
  iconName?: string;
  seoTitle?: string;
  seoContent?: string;
  faqs?: CategoryFaq[];
  displayOrder?: number;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface ProductVariant {
  _id?: string;
  id?: string;
  color?: string;
  ram?: string;
  rom?: string;
  attributes?: Record<string, string>;
  importPrice?: number | string;
  price: number | string;
  salePrice?: number | string;
  inventory?: Array<{
    branch: string | Branch;
    stock: number;
  }>;
  sku?: string;
  variantImage?: string | null;
}

export interface Product {
  _id: string;
  id?: string;
  name: string;
  images: Array<{
    url: string;
    isThumbnail?: boolean;
    order?: number;
    alt?: string;
    _id?: string;
  }>;
  video?: string | null;
  category: string | Category;
  brand: string;
  description?: string;
  ratingsAverage?: number;
  ratingsCount?: number;
  slug?: string;
  variants?: ProductVariant[];
  specs?: ProductSpec[];
  isUsed?: boolean;
  discountDMember?: number;
  tradeInBonus?: number;
  isActive?: boolean;
  imageUrl?: string | null;
  priceRange?: { min: number; max: number } | null;
  totalStock?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Review {
  _id: string;
  id?: string;
  product: string | Product;
  user: string | User;
  parentId?: string | Review | null;
  rating?: number;
  content: string;
  images?: string[];
  isApproved?: boolean;
  createdAt?: string;
  updatedAt?: string;
}
