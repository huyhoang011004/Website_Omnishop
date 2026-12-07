export interface DiscountPriceOptions {
  isDMember?: boolean;
  dMemberDiscountRate?: number;
  tradeInBonus?: number;
}

/**
 * Tính toán giá sau khi áp dụng các mức giảm giá cho hệ thống Di Động Việt.
 */
export function calculateDiscountedPrice(
  originalPrice: number,
  options: DiscountPriceOptions = {},
): number {
  const { isDMember = false, dMemberDiscountRate = 1, tradeInBonus = 0 } = options;

  let finalPrice = originalPrice;

  if (isDMember) {
    finalPrice -= (finalPrice * dMemberDiscountRate) / 100;
  }

  finalPrice -= tradeInBonus;

  return Math.max(Math.round(finalPrice), 0);
}
