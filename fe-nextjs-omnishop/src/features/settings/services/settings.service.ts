import { serverFetchJson } from '../../../lib/server-fetch.ts';
import { resolveImageUrl } from '../../../lib/utils.ts';

export interface PublicStoreSettings {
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

export const DEFAULT_PUBLIC_SETTINGS: PublicStoreSettings = {
  storeName: 'OmniShop',
  tagline: 'Nền tảng mua sắm trực tuyến',
  logoUrl: '',
  faviconUrl: '',
  primaryColor: '#be1e2d',
  hotline: '1800.6018',
  supportEmail: 'support@omnishop.vn',
  seoTitle: '',
  seoDescription: '',
  freeShippingThreshold: 500000,
  defaultShippingFee: 30000,
  multiBranchEnabled: true,
  defaultBranchId: null,
  enableTradeIn: false,
  enableStudentVerification: false,
  enableFlashSale: true,
  enableChatbot: true,
};

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const OKLCH_COLOR_RE = /^oklch\(\s*[\d.]+%?\s+[\d.]+\s+[\d.]+(?:\s*\/\s*[\d.]+%?)?\s*\)$/;

export function sanitizeCssColor(color?: string | null): string {
  if (!color || typeof color !== 'string') {
    return DEFAULT_PUBLIC_SETTINGS.primaryColor;
  }
  const trimmed = color.trim();
  if (HEX_COLOR_RE.test(trimmed) || OKLCH_COLOR_RE.test(trimmed)) {
    return trimmed;
  }
  return DEFAULT_PUBLIC_SETTINGS.primaryColor;
}

export async function getPublicSettings(): Promise<PublicStoreSettings> {
  const res = await serverFetchJson<{
    success?: boolean;
    data?: Partial<PublicStoreSettings>;
  }>('/settings/public', {
    revalidate: 300,
    tags: ['settings'],
  });

  if (!res?.data) {
    return DEFAULT_PUBLIC_SETTINGS;
  }

  const rawLogo = typeof res.data.logoUrl === 'string' ? res.data.logoUrl.trim() : '';
  const rawFavicon = typeof res.data.faviconUrl === 'string' ? res.data.faviconUrl.trim() : '';

  return {
    ...DEFAULT_PUBLIC_SETTINGS,
    ...res.data,
    logoUrl: rawLogo ? resolveImageUrl(rawLogo) : '',
    faviconUrl: rawFavicon ? resolveImageUrl(rawFavicon) : '',
    primaryColor: sanitizeCssColor(res.data.primaryColor),
  };
}
