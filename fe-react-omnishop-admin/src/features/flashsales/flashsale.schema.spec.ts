import { describe, expect, it } from 'vitest';
import {
  flashSaleSchema,
  toFlashSalePayload,
  toVnDateTimeLocalValue,
} from './flashsale.schema';

const VALID_INPUT = {
  name: 'Flash Sale Cuối Tuần',
  startDate: '2026-12-07T08:00',
  endDate: '2026-12-07T22:00',
  timeSlotsText: '9, 12, 15, 21',
  duration: 60,
  isActive: true,
  products: [
    {
      product: 'prod-1',
      name: 'iPhone 16',
      originalPrice: 20000000,
      flashSalePrice: 18000000,
      flashSaleStock: 10,
      userLimit: 1,
    },
  ],
};

describe('flashSaleSchema & VN timezone round-trip', () => {
  it('converts datetime-local values to UTC ISO using GMT+7 offset consistently', () => {
    const parsed = flashSaleSchema.parse(VALID_INPUT);
    const payload = toFlashSalePayload(parsed);

    expect(payload.startDate).toBe('2026-12-07T01:00:00.000Z');
    expect(payload.endDate).toBe('2026-12-07T15:00:00.000Z');
    expect(payload.timeSlots).toEqual([9, 12, 15, 21]);
    expect(toVnDateTimeLocalValue(payload.startDate)).toBe('2026-12-07T08:00');
    expect(toVnDateTimeLocalValue(payload.endDate)).toBe('2026-12-07T22:00');
  });

  it('rejects endDate <= startDate, invalid timeSlotsText, and overpriced flashSalePrice', () => {
    const badEnd = flashSaleSchema.safeParse({
      ...VALID_INPUT,
      endDate: '2026-12-07T07:00',
    });
    expect(badEnd.success).toBe(false);

    const badSlots = flashSaleSchema.safeParse({
      ...VALID_INPUT,
      timeSlotsText: '99, abc',
    });
    expect(badSlots.success).toBe(false);

    const overpriced = flashSaleSchema.safeParse({
      ...VALID_INPUT,
      products: [{ ...VALID_INPUT.products[0], flashSalePrice: 25000000 }],
    });
    expect(overpriced.success).toBe(false);
  });
});
