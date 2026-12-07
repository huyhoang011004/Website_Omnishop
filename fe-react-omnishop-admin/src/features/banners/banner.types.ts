export type BannerPosition =
  | 'carousel'
  | 'right'
  | 'horizontal'
  | 'grid'
  | 'customer_gallery'
  | 'partner_logos';

export interface Banner {
  _id: string;
  title: string;
  imageUrl: string;
  link: string;
  position: BannerPosition;
  isActive: boolean;
  order: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface BannerPayload {
  title: string;
  imageUrl: string;
  link: string;
  position: BannerPosition;
  isActive: boolean;
  order: number;
}

export interface BannerListResponse {
  success?: boolean;
  data?: Banner[];
  message?: string;
}

export interface BannerMutationResponse {
  success?: boolean;
  message?: string;
  data?: Banner;
}

export interface BannerUploadResponse {
  success?: boolean;
  url?: string;
  message?: string;
}
