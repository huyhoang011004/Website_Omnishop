import type { HSSVTier, Voucher, VoucherDiscountType } from '@/types';

export type { HSSVTier, Voucher, VoucherDiscountType };

export type VoucherFilterTab = 'all' | 'active' | 'expired' | 'locked';

export interface VoucherPayload {
  code: string;
  description?: string;
  discountType: VoucherDiscountType;
  discountValue?: number;
  maxDiscount?: number;
  minOrderAmount?: number;
  isHSSVOnly?: boolean;
  hssvTiers?: HSSVTier[];
  startDate: string;
  expiryDate: string;
  usageLimit: number;
  maxUsagePerUser?: number;
  isActive?: boolean;
}
