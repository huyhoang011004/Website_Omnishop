import type { Voucher } from '@/types/voucher';

export interface VoucherLike extends Partial<Voucher> {
  code: string;
  title?: string;
  remainingUserUsage?: number;
  userUsageCount?: number;
  minSpend?: number;
  amount?: number;
  discountAmount?: number;
  percent?: number;
  maxAmount?: number;
}

export async function fetchVouchers(): Promise<VoucherLike[]> {
  try {
    const res = await fetch('/api/vouchers');
    if (!res.ok) return [];
    const json = await res.json();
    return Array.isArray(json?.data) ? (json.data as VoucherLike[]) : [];
  } catch {
    return [];
  }
}

export function calcVoucherValue(v: VoucherLike | null | undefined, total: number): number | null {
  if (!v) return null;

  const maxPerUser = v.maxUsagePerUser ?? 1;
  const remainingUser =
    typeof v.remainingUserUsage === 'number'
      ? v.remainingUserUsage
      : maxPerUser - (v.userUsageCount || 0);
  if (remainingUser <= 0) return null;

  const minSpend = typeof v.minOrderAmount === 'number' ? v.minOrderAmount : v.minSpend || 0;
  if (total < minSpend) return null;

  const used = typeof v.usedCount === 'number' ? v.usedCount : 0;
  const limit = typeof v.usageLimit === 'number' ? v.usageLimit : Infinity;
  if (used >= limit) return null;

  if (v.discountType === 'fixed') {
    return typeof v.discountValue === 'number'
      ? v.discountValue
      : v.amount || v.discountAmount || 0;
  }

  if (v.discountType === 'percentage') {
    const percent = typeof v.discountValue === 'number' ? v.discountValue : v.percent || 0;
    let val = Math.floor(total * (percent / 100));

    const maxDisc = typeof v.maxDiscount === 'number' ? v.maxDiscount : v.maxAmount;
    if (typeof maxDisc === 'number') val = Math.min(val, maxDisc);
    return val;
  }

  if (typeof v.amount === 'number') return v.amount;
  if (typeof v.discountAmount === 'number') return v.discountAmount;
  if (typeof v.discountValue === 'number') return v.discountValue;
  return 0;
}

export async function findVoucherByCode(code: string, total: number) {
  const list = await fetchVouchers();
  const upper = code.toUpperCase();
  const v = list.find((x) => String(x.code).toUpperCase() === upper);
  if (!v) return null;
  const value = calcVoucherValue(v, total);
  return { voucher: v, value };
}

export async function applyVoucherServer(code: string) {
  try {
    const res = await fetch('/api/cart/apply-voucher', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ voucherCode: code }),
    });
    const json = await res.json();
    return { status: res.status, data: json };
  } catch {
    return { status: 500, data: { success: false, message: 'Lỗi khi gọi server' } };
  }
}
