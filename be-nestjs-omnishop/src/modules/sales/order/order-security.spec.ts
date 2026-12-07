import { jest } from '@jest/globals';
import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';
import { Account, AccountRole, MembershipLevel } from '../../auth-user/account/schemas/account.schema';
import { FlashSaleRepository } from '../../catalog/flash-sale/repositories/flash-sale.repository';
import { ProductRepository } from '../../catalog/product/repositories/product.repository';
import { BranchRepository } from '../../fulfillment/branch/repositories/branch.repository';
import type { GhnService } from '../../fulfillment/ghn/ghn.service';
import { InventoryRepository } from '../../fulfillment/inventory/repositories/inventory.repository';
import { CartRepository } from '../cart/repositories/cart.repository';
import { VoucherRepository } from '../voucher/repositories/voucher.repository';
import { VoucherCalculatorService } from '../voucher/voucher-calculator.service';
import type { OrderLifecycleService as OrderLifecycleType } from './order-lifecycle.service';
import { OrderPricingService } from './order-pricing.service';
import { OrderRepository } from './repositories/order.repository';
import { Order, OrderStatus, PaymentMethod } from './schemas/order.schema';

jest.unstable_mockModule('@nestjs/config', () => ({
  ConfigService: class ConfigService {},
}));
jest.unstable_mockModule('@nestjs/jwt', () => ({
  JwtService: class JwtService {},
}));

let OrderLifecycleCtor: typeof OrderLifecycleType;

beforeAll(async () => {
  ({ OrderLifecycleService: OrderLifecycleCtor } = await import('./order-lifecycle.service'));
});

describe('Order Security & Concurrency [Spec-locked]', () => {
  const userId = new Types.ObjectId();
  const branchA = new Types.ObjectId();
  const productId = new Types.ObjectId();
  const variantId = new Types.ObjectId();

  const normalUser = {
    _id: userId,
    role: AccountRole.USER,
    membershipLevel: MembershipLevel.STANDARD,
  } as Account;

  let orderRepo: jest.Mocked<OrderRepository>;
  let productRepo: jest.Mocked<ProductRepository>;
  let inventoryRepo: jest.Mocked<InventoryRepository>;
  let flashSaleRepo: jest.Mocked<FlashSaleRepository>;
  let voucherRepo: jest.Mocked<VoucherRepository>;
  let voucherCalc: jest.Mocked<VoucherCalculatorService>;
  let cartRepo: jest.Mocked<CartRepository>;
  let branchRepo: jest.Mocked<BranchRepository>;
  let ghnService: jest.Mocked<GhnService>;
  let pricingService: OrderPricingService;
  let lifecycleService: OrderLifecycleType;

  const mockSession = {
    startTransaction: jest.fn(),
    commitTransaction: jest.fn(),
    abortTransaction: jest.fn(),
    endSession: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();

    orderRepo = {
      startSession: jest.fn().mockResolvedValue(mockSession as never),
      getMultiBranchConfig: jest.fn().mockResolvedValue({
        multiBranchEnabled: true,
        defaultBranchId: null,
      } as never),
      createWithSession: jest.fn().mockImplementation(async (data) => ({
        _id: new Types.ObjectId(),
        ...(data as object),
      }) as Order),
      findById: jest.fn(),
      findByIdPopulatedBranch: jest.fn(),
      atomicCancelOrder: jest.fn(),
      findAllPaginated: jest.fn(),
      searchOrders: jest.fn(),
    } as unknown as jest.Mocked<OrderRepository>;

    productRepo = {
      findById: jest.fn().mockResolvedValue({
        _id: productId,
        name: 'iPhone 16',
        discountDMember: 0,
        tradeInBonus: 0,
        images: [{ url: '/img.jpg' }],
        variants: [
          {
            _id: variantId,
            color: 'Đen',
            price: 20000000,
            salePrice: 18000000,
            importPrice: 15000000,
            sku: 'IP16-BLK',
          },
        ],
      } as never),
    } as unknown as jest.Mocked<ProductRepository>;

    inventoryRepo = {
      decrementStockIfAvailable: jest.fn().mockResolvedValue({ stock: 1 } as never),
      incrementStock: jest.fn().mockResolvedValue({ stock: 2 } as never),
    } as unknown as jest.Mocked<InventoryRepository>;

    flashSaleRepo = {
      findActiveSale: jest.fn().mockResolvedValue(null as never),
      incrementSoldCountIfAvailable: jest.fn(),
    } as unknown as jest.Mocked<FlashSaleRepository>;

    voucherRepo = {
      incrementUsedCountIfAvailable: jest.fn(),
      incrementUserUsageIfAvailable: jest.fn().mockResolvedValue(true as never),
      decrementUsedCount: jest.fn(),
      decrementUserUsage: jest.fn(),
    } as unknown as jest.Mocked<VoucherRepository>;

    voucherCalc = {
      calculateDiscount: jest.fn().mockResolvedValue({ discount: 0, reason: null } as never),
    } as unknown as jest.Mocked<VoucherCalculatorService>;

    cartRepo = {
      pullOrderedItems: jest.fn().mockResolvedValue(undefined as never),
    } as unknown as jest.Mocked<CartRepository>;

    branchRepo = {
      findById: jest.fn().mockResolvedValue({
        _id: branchA,
        name: 'Chi nhánh Q1',
        address: '123 Lê Lợi',
        phone: '0909000111',
      } as never),
    } as unknown as jest.Mocked<BranchRepository>;

    ghnService = {
      createShippingOrder: jest.fn(),
    } as unknown as jest.Mocked<GhnService>;

    pricingService = new OrderPricingService(
      productRepo,
      flashSaleRepo,
      voucherCalc,
    );
    lifecycleService = new OrderLifecycleCtor(
      orderRepo,
      pricingService,
      inventoryRepo,
      flashSaleRepo,
      voucherRepo,
      cartRepo,
      branchRepo,
      ghnService,
    );
  });

  const makeOrderPayload = (overrides: Record<string, unknown> = {}) => ({
    orderItems: [{ product: productId.toHexString(), variantId: variantId.toHexString(), qty: 1 }],
    shippingAddress: {
      fullName: 'Khach Hang',
      phone: '0901234567',
      province: 'HCM',
      district: 'Q1',
      ward: 'P1',
      streetAddress: '10 ABC',
    },
    paymentMethod: PaymentMethod.COD,
    branchId: branchA.toHexString(),
    ...overrides,
  });

  it('(a) ignores fake client discountVoucher/shippingPrice and computes totals server-side', async () => {
    const forgedPayload = makeOrderPayload({
      discountVoucher: 99999999,
      shippingPrice: 0,
      totalPrice: 1,
    });

    const created = await lifecycleService.createOrder(forgedPayload as never, normalUser);
    expect(created.itemsPrice).toBe(18000000);
    expect(created.discountVoucher).toBe(0);
    expect(created.totalPrice).toBe(18000000);
  });

  it('(b) handles concurrent Promise.all race condition for the last inventory item', async () => {
    let remaining = 1;
    inventoryRepo.decrementStockIfAvailable.mockImplementation(async () => {
      if (remaining > 0) {
        remaining -= 1;
        return { stock: 0 } as never;
      }
      return null;
    });

    const payload = makeOrderPayload();

    const results = await Promise.allSettled([
      lifecycleService.createOrder(payload, normalUser),
      lifecycleService.createOrder(payload, normalUser),
    ]);

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(mockSession.abortTransaction).toHaveBeenCalledTimes(1);
  });

  it('(c) atomically cancels pending order, restores inventory, decrements voucher, and rejects non-pending', async () => {
    const orderId = new Types.ObjectId().toHexString();
    orderRepo.findById.mockResolvedValue({
      _id: new Types.ObjectId(orderId),
      user: userId,
      branch: branchA,
      orderStatus: OrderStatus.PENDING,
      appliedVoucher: 'SALE50',
      orderItems: [
        {
          product: productId,
          qty: 2,
          sku: 'IP16-BLK',
        },
      ],
    } as unknown as Order);

    orderRepo.atomicCancelOrder.mockResolvedValueOnce({
      _id: new Types.ObjectId(orderId),
      orderStatus: OrderStatus.CANCELLED,
    } as unknown as Order);

    await lifecycleService.cancelOrder(orderId, normalUser);
    expect(inventoryRepo.incrementStock).toHaveBeenCalledWith(
      productId,
      'IP16-BLK',
      branchA,
      2,
      mockSession,
    );
    expect(voucherRepo.decrementUsedCount).toHaveBeenCalledWith('SALE50', mockSession);
    expect(voucherRepo.decrementUserUsage).toHaveBeenCalledWith(
      'SALE50',
      userId.toHexString(),
      mockSession,
    );

    // Reject cancelling when already in Chờ lấy hàng (TC19)
    orderRepo.findById.mockResolvedValue({
      _id: new Types.ObjectId(orderId),
      user: userId,
      branch: branchA,
      orderStatus: OrderStatus.PICKUP,
      orderItems: [],
    } as unknown as Order);
    orderRepo.atomicCancelOrder.mockResolvedValueOnce(null);

    await expect(lifecycleService.cancelOrder(orderId, normalUser)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('(d) enforces atomic maxUsagePerUser on concurrent orders and passes session (R2)', async () => {
    voucherCalc.calculateDiscount.mockResolvedValue({
      discount: 100000,
      reason: null,
      voucher: { code: 'ONCE', maxUsagePerUser: 1 } as never,
    });
    voucherRepo.incrementUsedCountIfAvailable.mockResolvedValue({ usedCount: 1 } as never);
    let userClaims = 0;
    voucherRepo.incrementUserUsageIfAvailable.mockImplementation(async () => {
      if (userClaims === 0) {
        userClaims += 1;
        return true;
      }
      return false;
    });

    const payload = makeOrderPayload({ appliedVoucher: 'ONCE' });

    const results = await Promise.allSettled([
      lifecycleService.createOrder(payload, normalUser),
      lifecycleService.createOrder(payload, normalUser),
    ]);

    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter((r) => r.status === 'rejected')).toHaveLength(1);
    expect(voucherCalc.calculateDiscount).toHaveBeenCalledWith(
      'ONCE',
      18000000,
      userId.toHexString(),
      mockSession,
    );
    expect(mockSession.abortTransaction).toHaveBeenCalledTimes(1);
  });
});
