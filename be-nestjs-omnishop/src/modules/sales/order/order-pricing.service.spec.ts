import { jest } from '@jest/globals';
import { Types } from 'mongoose';
import { Account, AccountRole, MembershipLevel } from '../../auth-user/account/schemas/account.schema';
import { FlashSaleRepository } from '../../catalog/flash-sale/repositories/flash-sale.repository';
import { ProductRepository } from '../../catalog/product/repositories/product.repository';
import { VoucherCalculatorService } from '../voucher/voucher-calculator.service';
import { OrderPricingService } from './order-pricing.service';

describe('OrderPricingService — StoreSettings shipping rule', () => {
  const productId = new Types.ObjectId();
  const variantId = new Types.ObjectId();
  const normalUser = {
    _id: new Types.ObjectId(),
    role: AccountRole.USER,
    membershipLevel: MembershipLevel.STANDARD,
  } as Account;

  const productRepo = {
    findById: jest.fn().mockResolvedValue({
      _id: productId,
      name: 'Áo thun',
      discountDMember: 0,
      tradeInBonus: 0,
      images: [{ url: '/img.jpg' }],
      variants: [
        {
          _id: variantId,
          attributes: { Size: 'M' },
          price: 500000,
          importPrice: 200000,
          sku: 'TEE-M',
        },
      ],
    } as never),
  } as unknown as jest.Mocked<ProductRepository>;

  const flashSaleRepo = {
    findActiveSale: jest.fn().mockResolvedValue(null as never),
  } as unknown as jest.Mocked<FlashSaleRepository>;

  const voucherCalc = {
    calculateDiscount: jest.fn().mockResolvedValue({ discount: 0, reason: null } as never),
  } as unknown as jest.Mocked<VoucherCalculatorService>;

  it('áp dụng freeShippingThreshold (>=) và defaultShippingFee từ StoreSettings', async () => {
    const mockSettingsService = {
      getPublicSettings: jest.fn<
        () => Promise<{ freeShippingThreshold: number; defaultShippingFee: number }>
      >(),
    };
    const pricingService = new OrderPricingService(
      productRepo,
      flashSaleRepo,
      voucherCalc,
      mockSettingsService as never,
    );

    mockSettingsService.getPublicSettings.mockResolvedValueOnce({
      freeShippingThreshold: 600000,
      defaultShippingFee: 25000,
    });
    const under = await pricingService.calculateOrderPricing({
      items: [{ product: productId.toHexString(), variantId: variantId.toHexString(), qty: 1 }],
      user: normalUser,
    });
    expect(under.shippingPrice).toBe(25000);

    mockSettingsService.getPublicSettings.mockResolvedValueOnce({
      freeShippingThreshold: 500000,
      defaultShippingFee: 25000,
    });
    const atThreshold = await pricingService.calculateOrderPricing({
      items: [{ product: productId.toHexString(), variantId: variantId.toHexString(), qty: 1 }],
      user: normalUser,
    });
    expect(atThreshold.shippingPrice).toBe(0);

    mockSettingsService.getPublicSettings.mockResolvedValueOnce({
      freeShippingThreshold: 0,
      defaultShippingFee: 25000,
    });
    const freeAll = await pricingService.calculateOrderPricing({
      items: [{ product: productId.toHexString(), variantId: variantId.toHexString(), qty: 1 }],
      user: normalUser,
    });
    expect(freeAll.shippingPrice).toBe(0);
  });
});
