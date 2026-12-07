import { describe, expect, it } from 'vitest';
import { toVoucherPayload, voucherSchema } from './voucher.schema';

describe('voucherSchema (Spec-locked Test)', () => {
  const validBase = {
    code: 'ddv500k',
    description: 'Giảm 500k cho iPhone',
    discountType: 'fixed' as const,
    discountValue: 500000,
    maxDiscount: 0,
    minOrderAmount: 5000000,
    isHSSVOnly: false,
    hssvTiers: [],
    usageLimit: 100,
    maxUsagePerUser: 1,
    startDate: '2026-12-01',
    expiryDate: '2026-12-31',
    isActive: true,
  };

  it('chấp nhận voucher hợp lệ và tự động in hoa code', () => {
    const parsed = voucherSchema.safeParse(validBase);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.code).toBe('DDV500K');
    }
  });

  it('từ chối giá trị âm', () => {
    const parsed = voucherSchema.safeParse({
      ...validBase,
      discountValue: -10000,
      minOrderAmount: -500,
    });
    expect(parsed.success).toBe(false);
  });

  it('từ chối khi expiryDate <= startDate', () => {
    const sameDay = voucherSchema.safeParse({
      ...validBase,
      startDate: '2026-12-15',
      expiryDate: '2026-12-15',
    });
    expect(sameDay.success).toBe(false);

    const earlierDay = voucherSchema.safeParse({
      ...validBase,
      startDate: '2026-12-20',
      expiryDate: '2026-12-10',
    });
    expect(earlierDay.success).toBe(false);
  });

  it('từ chối phần trăm giảm vượt quá 100%', () => {
    const parsed = voucherSchema.safeParse({
      ...validBase,
      discountType: 'percentage',
      discountValue: 120,
    });
    expect(parsed.success).toBe(false);
  });

  it('chuẩn hóa startDate và expiryDate theo múi giờ Asia/Ho_Chi_Minh (+07:00)', () => {
    const parsed = voucherSchema.parse(validBase);
    const payload = toVoucherPayload(parsed);
    expect(payload.startDate).toBe('2026-11-30T17:00:00.000Z');
    expect(payload.expiryDate).toBe('2026-12-31T16:59:59.999Z');
  });
});
