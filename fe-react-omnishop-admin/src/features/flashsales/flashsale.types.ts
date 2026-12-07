export interface FlashSaleProductItem {
  product: string;
  name: string;
  originalPrice: number;
  flashSalePrice: number;
  flashSaleStock: number;
  userLimit: number;
}

export interface FlashSaleProductRef {
  _id: string;
  name?: string;
  price?: number;
  variants?: Array<{
    price?: number | string;
  }>;
}

export interface FlashSaleProductRaw {
  product: string | FlashSaleProductRef;
  flashSalePrice: number;
  flashSaleStock: number;
  userLimit?: number;
}

export interface FlashSale {
  _id: string;
  name: string;
  startDate: string;
  endDate: string;
  timeSlots: number[];
  duration: number;
  products: FlashSaleProductRaw[];
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface FlashSalePayload {
  name: string;
  startDate: string;
  endDate: string;
  timeSlots: number[];
  duration: number;
  products: Array<{
    product: string;
    flashSalePrice: number;
    flashSaleStock: number;
    userLimit: number;
  }>;
  isActive: boolean;
}

export interface FlashSaleListResponse {
  success?: boolean;
  currentPage?: number;
  totalPages?: number;
  totalCount?: number;
  data?: FlashSale[];
  message?: string;
}

export interface FlashSaleDetailResponse {
  success?: boolean;
  data?: FlashSale;
  message?: string;
}

export interface FlashSaleMutationResponse {
  success?: boolean;
  message?: string;
  data?: FlashSale;
}

export interface ProductSearchItem {
  _id: string;
  name: string;
  price?: number;
  variants?: Array<{
    price?: number | string;
  }>;
}
