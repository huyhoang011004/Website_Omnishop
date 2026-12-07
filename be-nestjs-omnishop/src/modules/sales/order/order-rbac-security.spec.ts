import { jest } from '@jest/globals';
import { BadRequestException, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Types } from 'mongoose';
import { BranchScopeGuard } from '../../../common/guards/branch-scope.guard';
import { ROLES_KEY } from '../../../common/guards/roles.decorator';
import { Account, AccountRole, MembershipLevel } from '../../auth-user/account/schemas/account.schema';
import { FlashSaleRepository } from '../../catalog/flash-sale/repositories/flash-sale.repository';
import { ProductRepository } from '../../catalog/product/repositories/product.repository';
import { BranchRepository } from '../../fulfillment/branch/repositories/branch.repository';
import type { GhnService } from '../../fulfillment/ghn/ghn.service';
import { InventoryRepository } from '../../fulfillment/inventory/repositories/inventory.repository';
import { CartRepository } from '../cart/repositories/cart.repository';
import { VoucherRepository } from '../voucher/repositories/voucher.repository';
import { VoucherCalculatorService } from '../voucher/voucher-calculator.service';
import type { OrderController as OrderControllerType } from './order.controller';
import type { OrderLifecycleService as OrderLifecycleType } from './order-lifecycle.service';
import { OrderPricingService } from './order-pricing.service';
import { OrderQueryService } from './order-query.service';
import { OrderReturnService } from './order-return.service';
import { OrderRepository } from './repositories/order.repository';
import { Order, OrderStatus, PaymentMethod } from './schemas/order.schema';

jest.unstable_mockModule('@nestjs/config', () => ({
  ConfigService: class ConfigService {},
}));
jest.unstable_mockModule('@nestjs/jwt', () => ({
  JwtService: class JwtService {},
}));

let OrderLifecycleCtor: typeof OrderLifecycleType;
let OrderControllerRef: typeof OrderControllerType;

beforeAll(async () => {
  ({ OrderLifecycleService: OrderLifecycleCtor } = await import('./order-lifecycle.service'));
  ({ OrderController: OrderControllerRef } = await import('./order.controller'));
});

describe('Order RBAC, BranchScope & Pagination [Spec-locked]', () => {
  const userId = new Types.ObjectId();
  const otherUserId = new Types.ObjectId();
  const branchA = new Types.ObjectId();
  const branchB = new Types.ObjectId();
  const productId = new Types.ObjectId();
  const variantId = new Types.ObjectId();

  const normalUser = {
    _id: userId,
    role: AccountRole.USER,
    membershipLevel: MembershipLevel.STANDARD,
  } as Account;

  const branchManagerA = {
    _id: new Types.ObjectId(),
    role: AccountRole.BRANCH_MANAGER,
    assignedBranch: branchA,
  } as Account;

  let orderRepo: jest.Mocked<OrderRepository>;
  let productRepo: jest.Mocked<ProductRepository>;
  let pricingService: OrderPricingService;
  let lifecycleService: OrderLifecycleType;
  let queryService: OrderQueryService;
  let returnService: OrderReturnService;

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
        variants: [{ _id: variantId, color: 'Đen', price: 20000000, salePrice: 18000000, importPrice: 15000000, sku: 'IP16-BLK' }],
      } as never),
    } as unknown as jest.Mocked<ProductRepository>;

    pricingService = new OrderPricingService(
      productRepo,
      { findActiveSale: jest.fn().mockResolvedValue(null as never) } as unknown as FlashSaleRepository,
      { calculateDiscount: jest.fn().mockResolvedValue({ discount: 0, reason: null } as never) } as unknown as VoucherCalculatorService,
    );

    lifecycleService = new OrderLifecycleCtor(
      orderRepo,
      pricingService,
      { decrementStockIfAvailable: jest.fn().mockResolvedValue({ stock: 1 } as never) } as unknown as InventoryRepository,
      { incrementSoldCountIfAvailable: jest.fn() } as unknown as FlashSaleRepository,
      { incrementUsedCountIfAvailable: jest.fn(), incrementUserUsageIfAvailable: jest.fn() } as unknown as VoucherRepository,
      { pullOrderedItems: jest.fn().mockResolvedValue(undefined as never) } as unknown as CartRepository,
      { findById: jest.fn().mockResolvedValue({ _id: branchA, name: 'Q1' } as never) } as unknown as BranchRepository,
      { createShippingOrder: jest.fn() } as unknown as GhnService,
    );

    queryService = new OrderQueryService(orderRepo, pricingService, { findById: jest.fn() } as never);
    returnService = new OrderReturnService(orderRepo, {} as never);
  });

  it('(d) enforces RBAC, ownership, and BranchScopeGuard matrix', async () => {
    const reflector = new Reflector();
    expect(reflector.get<AccountRole[]>(ROLES_KEY, OrderControllerRef.prototype.deleteOrder)).toEqual([
      AccountRole.ADMIN,
    ]);
    expect(reflector.get<AccountRole[]>(ROLES_KEY, OrderControllerRef.prototype.updateOrderToPaid)).toEqual([
      AccountRole.ADMIN,
      AccountRole.BRANCH_MANAGER,
      AccountRole.STAFF,
    ]);

    const orderId = new Types.ObjectId().toHexString();
    orderRepo.findById.mockResolvedValue({
      _id: new Types.ObjectId(orderId),
      user: otherUserId,
      branch: branchA,
      orderStatus: OrderStatus.DELIVERED,
    } as unknown as Order);

    await expect(lifecycleService.cancelOrder(orderId, normalUser)).rejects.toThrow(ForbiddenException);
    await expect(returnService.confirmOrderReceived(orderId, userId.toHexString())).rejects.toThrow(
      ForbiddenException,
    );
    await expect(
      returnService.requestOrderReturn(orderId, userId.toHexString(), { reason: 'Loi' }),
    ).rejects.toThrow(ForbiddenException);

    const guard = new BranchScopeGuard();
    const mockCtx = {
      switchToHttp: () => ({
        getRequest: () => ({
          user: branchManagerA,
          query: { branchId: branchB.toHexString() },
          body: {},
        }),
      }),
    } as unknown as ExecutionContext;
    expect(() => guard.canActivate(mockCtx)).toThrow(ForbiddenException);

    await expect(
      queryService.searchOrders('0901234567', { role: AccountRole.STAFF } as Account),
    ).rejects.toThrow(ForbiddenException);

    orderRepo.searchOrders.mockResolvedValue([]);
    await queryService.searchOrders('0901234567', normalUser);
    expect(orderRepo.searchOrders).toHaveBeenCalledWith(
      expect.objectContaining({ user: userId, 'shippingAddress.phone': '0901234567' }),
      5,
    );
  });

  it('(e) paginates getAllOrders (limit <= 100) and auto-fallbacks defaultBranchId when multiBranchEnabled=false', async () => {
    orderRepo.findAllPaginated.mockResolvedValue({ items: [], total: 0 });
    await queryService.getAllOrders({ page: 1, limit: 500 }, branchA.toHexString());
    expect(orderRepo.findAllPaginated).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1, limit: 100, branchId: branchA.toHexString() }),
    );

    orderRepo.getMultiBranchConfig.mockResolvedValueOnce({
      multiBranchEnabled: false,
      defaultBranchId: branchA.toHexString(),
    });
    const orderNoBranch = await lifecycleService.createOrder(
      {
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
      },
      normalUser,
    );
    expect(String(orderNoBranch.branch)).toBe(branchA.toHexString());

    orderRepo.getMultiBranchConfig.mockResolvedValueOnce({ multiBranchEnabled: true, defaultBranchId: null });
    await expect(
      lifecycleService.createOrder(
        {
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
        },
        normalUser,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('(f) applies DIAMOND tier discount when discountDMember > 0 and strips flashSaleStock in preview (R5, R7)', async () => {
    productRepo.findById.mockResolvedValueOnce({
      _id: productId,
      name: 'iPhone 16',
      discountDMember: 1,
      tradeInBonus: 0,
      images: [{ url: '/img.jpg' }],
      variants: [{ _id: variantId, color: 'Đen', price: 10000000, salePrice: 10000000, importPrice: 8000000, sku: 'IP16-BLK' }],
    } as never);

    const diamondRes = await pricingService.calculateOrderPricing({
      items: [{ product: productId.toHexString(), variantId: variantId.toHexString(), qty: 1 }],
      user: { _id: userId, membershipLevel: MembershipLevel.DIAMOND },
    });
    expect(diamondRes.discountDMember).toBe(300000);

    const preview = await queryService.checkoutPreview(userId.toHexString(), {
      orderItems: [{ product: productId.toHexString(), variantId: variantId.toHexString(), qty: 1 }],
    });
    expect('flashSaleStock' in preview.orderItems[0]).toBe(false);
    expect('importPrice' in preview.orderItems[0]).toBe(false);
  });
});
