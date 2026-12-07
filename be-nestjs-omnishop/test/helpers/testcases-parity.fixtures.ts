import { jest } from '@jest/globals';
import { Types } from 'mongoose';
import { AnalyticsRepository } from '../../src/modules/analytics/repositories/analytics.repository';
import { Product } from '../../src/modules/catalog/product/schemas/product.schema';
import { BranchRepository } from '../../src/modules/fulfillment/branch/repositories/branch.repository';
import type { GhnService } from '../../src/modules/fulfillment/ghn/ghn.service';
import { InventoryRepository } from '../../src/modules/fulfillment/inventory/repositories/inventory.repository';
import { CartService } from '../../src/modules/sales/cart/cart.service';
import { CartRepository } from '../../src/modules/sales/cart/repositories/cart.repository';
import { OrderPricingService } from '../../src/modules/sales/order/order-pricing.service';
import { OrderRepository } from '../../src/modules/sales/order/repositories/order.repository';
import { VoucherRepository } from '../../src/modules/sales/voucher/repositories/voucher.repository';
import { VoucherCalculatorService } from '../../src/modules/sales/voucher/voucher-calculator.service';

export interface CartTestHarness {
  cartRepo: jest.Mocked<CartRepository>;
  voucherCalc: jest.Mocked<VoucherCalculatorService>;
  cartService: CartService;
}

export interface OrderTestHarness {
  orderRepo: jest.Mocked<OrderRepository>;
  inventoryRepo: jest.Mocked<InventoryRepository>;
  voucherRepo: jest.Mocked<VoucherRepository>;
  cartRepo: jest.Mocked<CartRepository>;
  branchRepo: jest.Mocked<BranchRepository>;
  ghnService: jest.Mocked<GhnService>;
  pricing: OrderPricingService;
}

export function createCartTestHarness(mockProduct: Product): CartTestHarness {
  const cartRepo = {
    findDocByUserId: jest.fn().mockResolvedValue(null as never),
    createForUser: jest.fn().mockImplementation(async (_u, items) => ({ items }) as never),
    saveCartDoc: jest.fn().mockImplementation(async (doc) => doc as never),
    getTotalStockBySku: jest.fn().mockResolvedValue(3 as never),
  } as unknown as jest.Mocked<CartRepository>;
  const productRepo = { findById: jest.fn().mockResolvedValue(mockProduct as never) };
  const flashSaleRepo = { findActiveSale: jest.fn().mockResolvedValue(null as never) };
  const voucherCalc = {
    calculateDiscount: jest.fn(),
  } as unknown as jest.Mocked<VoucherCalculatorService>;
  const cartService = new CartService(
    cartRepo,
    productRepo as never,
    flashSaleRepo as never,
    voucherCalc,
  );
  return { cartRepo, voucherCalc, cartService };
}

export function createAnalyticsRepoMock(): AnalyticsRepository {
  return {
    aggregateChartData: jest.fn().mockResolvedValue([] as never),
    aggregateLowStockProducts: jest.fn().mockResolvedValue([{ stock: 2 }] as never),
    aggregateDashboardOrders: jest.fn().mockResolvedValue({
      todayAgg: [],
      yesterdayAgg: [],
      topVoucherAgg: [],
      channelsAgg: [],
      recentOrders: [],
      branchSpeedAgg: [],
    } as never),
    aggregateDashboardInventoryAndVouchers: jest.fn().mockResolvedValue({
      stockAgg: [],
      oldStockCount: 0,
      expiringVouchers: [],
    } as never),
    aggregateBestSellingProducts: jest.fn().mockResolvedValue([] as never),
  } as unknown as AnalyticsRepository;
}

export function createParityIds() {
  return {
    userId: new Types.ObjectId(),
    branchId: new Types.ObjectId(),
    productId: new Types.ObjectId(),
    variantId: new Types.ObjectId(),
  };
}

export function createMockProduct(productId: Types.ObjectId, variantId: Types.ObjectId): Product {
  return {
    _id: productId,
    name: 'iPhone 16 Pro Max',
    slug: 'iphone-16-pro-max',
    brand: 'Apple',
    isActive: true,
    discountDMember: 0,
    tradeInBonus: 0,
    images: [{ url: '/iphone16.jpg' }],
    variants: [
      {
        _id: variantId,
        color: 'Titan',
        price: 34990000,
        salePrice: 32990000,
        importPrice: 28000000,
        sku: 'IP16PM-256',
      },
    ],
  } as unknown as Product;
}

export function createOrderTestHarness(mockProduct: Product): OrderTestHarness {
  const mockSession = {
    startTransaction: jest.fn(),
    commitTransaction: jest.fn(),
    abortTransaction: jest.fn(),
    endSession: jest.fn(),
  };
  const orderRepo = {
    startSession: jest.fn().mockResolvedValue(mockSession as never),
    getMultiBranchConfig: jest.fn().mockResolvedValue({
      multiBranchEnabled: true,
      defaultBranchId: null,
    } as never),
    createWithSession: jest.fn().mockImplementation(async (d: unknown) => ({
      _id: new Types.ObjectId(),
      ...(d as Record<string, unknown>),
    }) as never),
    findAllPaginated: jest.fn().mockResolvedValue({ items: [], total: 0 } as never),
    findById: jest.fn(),
    findByIdPopulatedBranch: jest.fn(),
    atomicCancelOrder: jest.fn(),
    updateById: jest.fn(),
  } as unknown as jest.Mocked<OrderRepository>;
  const inventoryRepo = {
    decrementStockIfAvailable: jest.fn().mockResolvedValue({ stock: 4 } as never),
    incrementStock: jest.fn().mockResolvedValue({ stock: 5 } as never),
  } as unknown as jest.Mocked<InventoryRepository>;
  const voucherRepo = {
    incrementUsedCountIfAvailable: jest.fn().mockResolvedValue({ usedCount: 1 } as never),
    incrementUserUsageIfAvailable: jest.fn().mockResolvedValue(true as never),
    decrementUsedCount: jest.fn().mockResolvedValue({ usedCount: 0 } as never),
    decrementUserUsage: jest.fn().mockResolvedValue(undefined as never),
  } as unknown as jest.Mocked<VoucherRepository>;
  const cartRepo = {
    pullOrderedItems: jest.fn().mockResolvedValue(undefined as never),
  } as unknown as jest.Mocked<CartRepository>;
  const branchRepo = {
    findById: jest.fn().mockResolvedValue({ name: 'Q1' } as never),
  } as unknown as jest.Mocked<BranchRepository>;
  const ghnService = {
    createShippingOrder: jest.fn().mockRejectedValue(new Error('GHN down') as never),
  } as unknown as jest.Mocked<GhnService>;
  const pricing = new OrderPricingService(
    { findById: jest.fn().mockResolvedValue(mockProduct as never) } as never,
    { findActiveSale: jest.fn().mockResolvedValue(null as never) } as never,
    {
      calculateDiscount: jest.fn().mockResolvedValue({
        discount: 100000,
        reason: null,
        voucher: { code: 'COD100', maxUsagePerUser: 1 },
      } as never),
    } as never,
  );

  return {
    orderRepo,
    inventoryRepo,
    voucherRepo,
    cartRepo,
    branchRepo,
    ghnService,
    pricing,
  };
}
