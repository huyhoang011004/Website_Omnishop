import { jest } from '@jest/globals';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { FlashSaleRepository } from '../../catalog/flash-sale/repositories/flash-sale.repository';
import { ProductRepository } from '../../catalog/product/repositories/product.repository';
import { Product } from '../../catalog/product/schemas/product.schema';
import { VoucherCalculatorService } from '../voucher/voucher-calculator.service';
import { CartService } from './cart.service';
import { CartRepository } from './repositories/cart.repository';
import { Cart } from './schemas/cart.schema';

describe('CartService', () => {
  let service: CartService;
  let cartRepo: jest.Mocked<CartRepository>;
  let productRepo: jest.Mocked<ProductRepository>;
  let flashSaleRepo: jest.Mocked<FlashSaleRepository>;
  let voucherCalc: jest.Mocked<VoucherCalculatorService>;

  const userId = new Types.ObjectId().toHexString();
  const productId = new Types.ObjectId().toHexString();
  const variantId = new Types.ObjectId().toHexString();

  const mockProduct = {
    _id: new Types.ObjectId(productId),
    name: 'iPhone 16 Pro Max',
    variants: [
      {
        _id: new Types.ObjectId(variantId),
        color: 'Titan',
        ram: '8GB',
        rom: '256GB',
        price: 34990000,
        salePrice: 32990000,
        importPrice: 28000000,
        sku: 'IP16PM-256',
      },
    ],
  } as unknown as Product;

  beforeEach(() => {
    cartRepo = {
      findDocByUserId: jest.fn(),
      findDocPopulatedByUserId: jest.fn(),
      createForUser: jest.fn(),
      saveCartDoc: jest.fn(),
      getTotalStockBySku: jest.fn(),
      getStockMaps: jest.fn(),
    } as unknown as jest.Mocked<CartRepository>;

    productRepo = {
      findById: jest.fn(),
    } as unknown as jest.Mocked<ProductRepository>;

    flashSaleRepo = {
      findActiveSale: jest.fn(),
    } as unknown as jest.Mocked<FlashSaleRepository>;

    voucherCalc = {
      calculateDiscount: jest.fn(),
    } as unknown as jest.Mocked<VoucherCalculatorService>;

    service = new CartService(cartRepo, productRepo, flashSaleRepo, voucherCalc);
  });

  it('adds product with FlashSale price using VN timezone (TC06)', async () => {
    productRepo.findById.mockResolvedValue(mockProduct);
    cartRepo.getTotalStockBySku.mockResolvedValue(10);
    const vnHour = Number(
      new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Ho_Chi_Minh',
        hour: '2-digit',
        hour12: false,
      }).format(new Date()),
    );
    flashSaleRepo.findActiveSale.mockResolvedValue({
      timeSlots: [vnHour === 24 ? 0 : vnHour],
      duration: 60,
      products: [{ product: new Types.ObjectId(productId), flashSalePrice: 29990000 }],
    } as never);
    cartRepo.findDocByUserId.mockResolvedValue(null);
    cartRepo.createForUser.mockImplementation(async (_u, items) => ({ items }) as unknown as Cart);

    const cart = await service.addToCart(userId, { productId, variantId, quantity: 1 });
    expect(cart.items[0].price).toBe(29990000);
  });

  it('throws BadRequestException when quantity exceeds stock (TC07)', async () => {
    productRepo.findById.mockResolvedValue(mockProduct);
    cartRepo.getTotalStockBySku.mockResolvedValue(2);

    await expect(
      service.addToCart(userId, { productId, variantId, quantity: 5 }),
    ).rejects.toThrow(BadRequestException);
  });

  it('throws NotFoundException when variantId is invalid (TC08)', async () => {
    productRepo.findById.mockResolvedValue(mockProduct);

    await expect(
      service.addToCart(userId, {
        productId,
        variantId: new Types.ObjectId().toHexString(),
        quantity: 1,
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('applies valid voucher and rejects exhausted voucher (TC10, TC11)', async () => {
    cartRepo.findDocByUserId.mockResolvedValue({
      items: [{ price: 30000000, quantity: 1 }],
      appliedVoucher: null,
      discountAmount: 0,
    } as never);
    cartRepo.saveCartDoc.mockImplementation(async (doc) => doc as unknown as Cart);

    voucherCalc.calculateDiscount.mockResolvedValueOnce({
      discount: 500000,
      reason: null,
      voucher: { code: 'SALE500' } as never,
    });

    const okRes = await service.applyVoucher(userId, { voucherCode: 'SALE500' });
    expect(okRes.data.discountAmount).toBe(500000);
    expect(okRes.data.finalPrice).toBe(29500000);

    voucherCalc.calculateDiscount.mockResolvedValueOnce({
      discount: 0,
      reason: 'Mã đã hết hạn hoặc hết lượt',
    });

    await expect(service.applyVoucher(userId, { voucherCode: 'FULL' })).rejects.toThrow(
      BadRequestException,
    );
  });
});
