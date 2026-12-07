import type { Branch, Category, Product, ProductVariant } from '@/types';

export interface ProductListResponse {
  currentPage: number;
  totalPages: number;
  totalProducts: number;
  products: Product[];
}

export interface ProductMutationResponse {
  message?: string;
  data?: Product;
}

export interface ProductImageOrderItem {
  imageId: string;
  order: number;
}

export interface ProductImageSlot {
  id: string;
  existingId?: string;
  url: string;
  file?: File;
  isThumbnail: boolean;
  isNew: boolean;
}

export interface VariantFormItem {
  color: string;
  ram?: string;
  rom?: string;
  importPrice: number;
  price: number;
  salePrice?: number;
  sku: string;
  variantImage?: string;
  inventory: Array<{
    branch: string;
    stock: number;
  }>;
}

export type { Branch, Category, Product, ProductVariant };
