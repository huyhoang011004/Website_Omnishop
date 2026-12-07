import type { Product, ProductVariant } from './product';

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  success?: boolean;
  data?: T[];
  products?: T[];
  blogs?: T[];
  total?: number;
  totalProducts?: number;
  page?: number;
  currentPage?: number;
  limit?: number;
  totalPages?: number;
  pagination?: PaginationMeta;
}

export interface Banner {
  _id: string;
  id?: string;
  title?: string;
  imageUrl: string;
  image?: string;
  mobileImageUrl?: string;
  link?: string;
  position: string;
  displayOrder?: number;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface FlashSaleProductItem {
  _id?: string;
  product: string | Product;
  variantId?: string;
  flashSalePrice: number;
  discountPercent?: number;
  quantity: number;
  sold?: number;
  soldCount?: number;
  flashSaleStock?: number;
}

export interface FlashSale {
  _id: string;
  id?: string;
  name: string;
  startTime: string;
  endTime: string;
  isActive?: boolean;
  isNextDay?: boolean;
  nextSlot?: number;
  products: FlashSaleProductItem[];
}

export interface CartItem {
  _id?: string;
  productId: string | Product;
  product?: Product;
  variantId: string;
  variant?: ProductVariant;
  name?: string;
  image?: string;
  price?: number;
  salePrice?: number;
  quantity: number;
  selectedColor?: string;
  selectedStorage?: string;
  sku?: string;
}

export interface PublicSettings {
  siteName?: string;
  logoUrl?: string;
  hotline?: string;
  email?: string;
  multiBranchEnabled?: boolean;
  defaultBranchId?: string | null;
}
