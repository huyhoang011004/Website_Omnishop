import type { User } from './auth';

export interface Branch {
  _id: string;
  id?: string;
  name: string;
  address: string;
  phone: string;
  managerName?: string;
  ghnDistrictId?: number;
  isActive?: boolean;
  location?: {
    type: 'Point';
    coordinates: number[];
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface Category {
  _id: string;
  id?: string;
  name: string;
  slug?: string;
  parentCategory?: string | Category | null;
  ancestors?: Array<string | Category>;
  children?: Category[];
  image?: string;
  description?: string;
  brands?: string[];
  variantAttributes?: string[];
  specTemplates?: string[];
  iconName?: string;
  seoTitle?: string;
  seoDescription?: string;
  seoContent?: string;
  faqs?: Array<{ q: string; a: string }>;
  displayOrder?: number;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductVariant {
  _id?: string;
  id?: string;
  color?: string;
  ram?: string;
  rom?: string;
  attributes?: Record<string, string>;
  price: number | string;
  salePrice?: number | string;
  inventory?: Array<{
    branch: string | Branch;
    stock: number;
  }>;
  sku?: string;
  storage?: string;
  variantImage?: string | null;
}

export interface ProductSpecItem {
  label: string;
  value: string;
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
  specs?: ProductSpecItem[];
  specifications?: Record<string, string | number | boolean | null | undefined>;
  variants?: ProductVariant[];
  isUsed?: boolean;
  condition?: string;
  warrantyPeriod?: string;
  discountDMember?: number;
  tradeInBonus?: number;
  isActive?: boolean;
  // Virtuals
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
