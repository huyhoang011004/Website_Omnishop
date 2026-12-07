export interface StoreSettings {
  storeName: string;
  tagline: string;
  logoUrl: string;
  faviconUrl: string;
  primaryColor: string;
  hotline: string;
  supportEmail: string;
  seoTitle: string;
  seoDescription: string;
  freeShippingThreshold: number;
  defaultShippingFee: number;
  multiBranchEnabled: boolean;
  defaultBranchId: string | null;
  enableTradeIn: boolean;
  enableStudentVerification: boolean;
  enableFlashSale: boolean;
  enableChatbot: boolean;
}

export interface StoreSettingsResponse {
  success: boolean;
  message?: string;
  data: StoreSettings;
}

export interface StoreSettingUploadResponse {
  success: boolean;
  message?: string;
  url?: string;
}
