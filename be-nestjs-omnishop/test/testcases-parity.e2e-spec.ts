import { jest } from '@jest/globals';
import {
  BadRequestException,
  ExecutionContext,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import type { JwtService } from '@nestjs/jwt';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { Types } from 'mongoose';
import type { JwtAuthGuard as JwtAuthGuardType } from '../src/common/guards/jwt-auth.guard';
import { RolesGuard } from '../src/common/guards/roles.guard';
import { Account, AccountRole, MembershipLevel } from '../src/modules/auth-user/account/schemas/account.schema';
import type { AnalyticsController as AnalyticsControllerType } from '../src/modules/analytics/analytics.controller';
import { AnalyticsPeriod } from '../src/modules/analytics/dto/analytics.dto';
import { RevenueAnalyticsService } from '../src/modules/analytics/revenue-analytics.service';
import { StockAnalyticsService } from '../src/modules/analytics/stock-analytics.service';
import type { ProductAdminController as ProductAdminControllerType } from '../src/modules/catalog/product/product.admin.controller';
import type { ProductPublicService as ProductPublicServiceType } from '../src/modules/catalog/product/product-public.service';
import { UpdateCartItemDto } from '../src/modules/sales/cart/dto/cart.dto';
import { CreateOrderDto } from '../src/modules/sales/order/dto/order.dto';
import type { OrderLifecycleService as OrderLifecycleType } from '../src/modules/sales/order/order-lifecycle.service';
import { OrderQueryService } from '../src/modules/sales/order/order-query.service';
import { OrderReturnService } from '../src/modules/sales/order/order-return.service';
import { OrderStatus, PaymentMethod } from '../src/modules/sales/order/schemas/order.schema';
import {
  createAnalyticsRepoMock,
  createCartTestHarness,
  createMockProduct,
  createOrderTestHarness,
  createParityIds,
} from './helpers/testcases-parity.fixtures';

jest.unstable_mockModule('@nestjs/config', () => ({
  ConfigService: class ConfigService {},
}));
jest.unstable_mockModule('@nestjs/jwt', () => ({
  JwtService: class JwtService {},
}));

let OrderLifecycleCtor: typeof OrderLifecycleType;
let JwtAuthGuardCtor: typeof JwtAuthGuardType;
let ProductPublicServiceCtor: typeof ProductPublicServiceType;
let AnalyticsControllerRef: typeof AnalyticsControllerType;
let ProductAdminControllerRef: typeof ProductAdminControllerType;

beforeAll(async () => {
  ({ OrderLifecycleService: OrderLifecycleCtor } = await import(
    '../src/modules/sales/order/order-lifecycle.service'
  ));
  ({ JwtAuthGuard: JwtAuthGuardCtor } = await import('../src/common/guards/jwt-auth.guard'));
  ({ ProductPublicService: ProductPublicServiceCtor } = await import(
    '../src/modules/catalog/product/product-public.service'
  ));
  ({ AnalyticsController: AnalyticsControllerRef } = await import(
    '../src/modules/analytics/analytics.controller'
  ));
  ({ ProductAdminController: ProductAdminControllerRef } = await import(
    '../src/modules/catalog/product/product.admin.controller'
  ));
});

describe('TESTCASES.md Parity Suite (TC01–TC30)', () => {
  const { userId, branchId, productId, variantId } = createParityIds();
  const mockProduct = createMockProduct(productId, variantId);

  it('TC01–TC05: Product search, empty search, category filter, detail by slug, and 404', async () => {
    const productRepo = {
      searchByRegexAggregation: jest.fn().mockResolvedValue([mockProduct] as never),
      findPaginatedWithRelations: jest.fn().mockResolvedValue({ items: [mockProduct], total: 1 } as never),
      findOneWithRelations: jest.fn().mockImplementation(async (filter: unknown) => {
        const f = filter as { slug?: string };
        return f?.slug === 'iphone-16-pro-max' ? mockProduct : null;
      }),
    };
    const categoryRepo = {
      findById: jest.fn().mockResolvedValue({ _id: new Types.ObjectId(), name: 'Phone' } as never),
      findMany: jest.fn().mockResolvedValue([] as never),
    };
    const service = new ProductPublicServiceCtor(
      productRepo as never,
      categoryRepo as never,
      { get: jest.fn().mockReturnValue('http://localhost:5000') } as never,
    );

    // TC01
    const found = await service.searchProducts({ q: 'iphone' });
    expect(found).toHaveLength(1);
    // TC02
    const empty = await service.searchProducts({ q: '   ' });
    expect(empty).toEqual([]);
    // TC03
    const catRes = await service.getProductsByCategory(new Types.ObjectId().toHexString(), {
      brand: 'Apple',
      sort: 'price_asc',
    });
    expect(catRes.products).toHaveLength(1);
    // TC04
    const detail = await service.getProductById('iphone-16-pro-max');
    expect(detail.name).toBe('iPhone 16 Pro Max');
    // TC05
    await expect(service.getProductById('non-existent')).rejects.toThrow(NotFoundException);
  });

  it('TC06–TC11: Cart add, stock guard, invalid variant, qty < 1 DTO, and voucher apply/exhausted', async () => {
    const { cartRepo, voucherCalc, cartService } = createCartTestHarness(mockProduct);

    // TC06
    const added = await cartService.addToCart(userId.toHexString(), {
      productId: productId.toHexString(),
      variantId: variantId.toHexString(),
      quantity: 1,
    });
    expect(added.items).toHaveLength(1);

    // TC07
    await expect(
      cartService.addToCart(userId.toHexString(), {
        productId: productId.toHexString(),
        variantId: variantId.toHexString(),
        quantity: 99,
      }),
    ).rejects.toThrow(BadRequestException);

    // TC08
    await expect(
      cartService.addToCart(userId.toHexString(), {
        productId: productId.toHexString(),
        variantId: new Types.ObjectId().toHexString(),
        quantity: 1,
      }),
    ).rejects.toThrow(NotFoundException);

    // TC09 (DTO qty < 1)
    const badQtyDto = plainToInstance(UpdateCartItemDto, {
      productId: productId.toHexString(),
      variantId: variantId.toHexString(),
      quantity: 0,
    });
    const dtoErrors = await validate(badQtyDto);
    expect(dtoErrors.length).toBeGreaterThan(0);

    // TC10 & TC11
    cartRepo.findDocByUserId.mockResolvedValue({
      items: [{ price: 32990000, quantity: 1 }],
      appliedVoucher: null,
      discountAmount: 0,
    } as never);
    voucherCalc.calculateDiscount.mockResolvedValueOnce({
      discount: 500000,
      reason: null,
      voucher: { code: 'SALE500' },
    } as never);
    const applied = await cartService.applyVoucher(userId.toHexString(), {
      voucherCode: 'SALE500',
    });
    expect(applied.data.discountAmount).toBe(500000);

    voucherCalc.calculateDiscount.mockResolvedValueOnce({
      discount: 0,
      reason: 'Mã đã hết hạn hoặc hết lượt',
    } as never);
    await expect(
      cartService.applyVoucher(userId.toHexString(), { voucherCode: 'EXHAUSTED' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('TC12, TC14–TC19, TC27–TC30: Order lifecycle, GHN non-blocking, rollback, and validation', async () => {
    const {
      orderRepo,
      inventoryRepo,
      voucherRepo,
      cartRepo,
      branchRepo,
      ghnService,
      pricing,
    } = createOrderTestHarness(mockProduct);

    const lifecycle = new OrderLifecycleCtor(
      orderRepo as never,
      pricing,
      inventoryRepo as never,
      { findActiveSale: jest.fn() } as never,
      voucherRepo as never,
      cartRepo as never,
      branchRepo as never,
      ghnService as never,
    );
    const querySvc = new OrderQueryService(orderRepo as never, pricing, {} as never);
    const returnSvc = new OrderReturnService(orderRepo as never, {} as never);
    const user = { _id: userId, role: AccountRole.USER, membershipLevel: MembershipLevel.STANDARD } as Account;

    // TC12: COD Order
    const created = await lifecycle.createOrder(
      {
        orderItems: [{ product: productId.toHexString(), variantId: variantId.toHexString(), qty: 1 }],
        shippingAddress: {
          fullName: 'A',
          phone: '0901234567',
          province: 'HCM',
          district: 'Q1',
          ward: 'P1',
          streetAddress: '1 ABC',
        },
        paymentMethod: PaymentMethod.COD,
        branchId: branchId.toHexString(),
        appliedVoucher: 'COD100',
      },
      user,
    );
    expect(created.totalPrice).toBe(32890000);
    expect(voucherRepo.incrementUsedCountIfAvailable).toHaveBeenCalled();
    expect(cartRepo.pullOrderedItems).toHaveBeenCalled();

    // TC14: getAllOrders
    const list = await querySvc.getAllOrders({ page: 1, limit: 20 });
    expect(list.items).toEqual([]);

    // TC15 & TC16 & TC17
    orderRepo.findByIdPopulatedBranch.mockResolvedValue({
      _id: new Types.ObjectId(),
      branch: { _id: branchId, ghnDistrictId: 1442 },
      orderStatus: OrderStatus.PENDING,
      orderItems: [],
    } as never);
    orderRepo.updateById.mockResolvedValue({ orderStatus: OrderStatus.PICKUP } as never);
    await expect(
      lifecycle.updateOrderStatus(new Types.ObjectId().toHexString(), { status: OrderStatus.PICKUP }),
    ).resolves.toBeDefined();
    await expect(
      lifecycle.updateOrderStatus(new Types.ObjectId().toHexString(), { status: OrderStatus.DELIVERED }),
    ).rejects.toThrow(BadRequestException);

    orderRepo.findByIdPopulatedBranch.mockResolvedValue({
      _id: new Types.ObjectId(),
      branch: { _id: branchId, ghnDistrictId: 1442 },
      orderStatus: OrderStatus.PICKUP,
      totalPrice: 1000000,
      shippingAddress: { fullName: 'A', phone: '090', province: 'H', district: 'Q', ward: 'W', streetAddress: 'S' },
      orderItems: [{ name: 'iPhone', qty: 1, price: 1000000 }],
    } as never);
    orderRepo.updateById.mockResolvedValue({ orderStatus: OrderStatus.SHIPPING } as never);
    await expect(
      lifecycle.updateOrderStatus(new Types.ObjectId().toHexString(), { status: OrderStatus.SHIPPING }),
    ).resolves.toBeDefined();

    // TC18 & TC19
    orderRepo.findById.mockResolvedValue({
      _id: new Types.ObjectId(),
      user: userId,
      branch: branchId,
      orderStatus: OrderStatus.PENDING,
      appliedVoucher: 'COD100',
      orderItems: [{ product: productId, sku: 'IP16PM-256', qty: 1 }],
    } as never);
    orderRepo.atomicCancelOrder.mockResolvedValueOnce({ orderStatus: OrderStatus.CANCELLED } as never);
    await lifecycle.cancelOrder(new Types.ObjectId().toHexString(), user);
    expect(inventoryRepo.incrementStock).toHaveBeenCalled();

    orderRepo.atomicCancelOrder.mockResolvedValueOnce(null as never);
    await expect(lifecycle.cancelOrder(new Types.ObjectId().toHexString(), user)).rejects.toThrow(
      BadRequestException,
    );

    // TC27: stock = 0 -> rollback
    inventoryRepo.decrementStockIfAvailable.mockResolvedValueOnce(null as never);
    await expect(
      lifecycle.createOrder(
        {
          orderItems: [{ product: productId.toHexString(), variantId: variantId.toHexString(), qty: 1 }],
          shippingAddress: { fullName: 'A', phone: '0901234567', province: 'H', district: 'Q', ward: 'W', streetAddress: 'S' },
          paymentMethod: PaymentMethod.COD,
          branchId: branchId.toHexString(),
        },
        user,
      ),
    ).rejects.toThrow(BadRequestException);

    // TC28: missing shippingAddress.phone -> DTO validation fails
    const badOrderDto = plainToInstance(CreateOrderDto, {
      orderItems: [{ product: productId.toHexString(), qty: 1 }],
      shippingAddress: { fullName: 'A', phone: '', province: 'H', district: 'Q', ward: 'W', streetAddress: 'S' },
      paymentMethod: PaymentMethod.COD,
      branchId: branchId.toHexString(),
    });
    expect((await validate(badOrderDto)).length).toBeGreaterThan(0);

    // TC29: missing branchId when multiBranchEnabled=true -> 400
    await expect(
      lifecycle.createOrder(
        {
          orderItems: [{ product: productId.toHexString(), variantId: variantId.toHexString(), qty: 1 }],
          shippingAddress: { fullName: 'A', phone: '0901234567', province: 'H', district: 'Q', ward: 'W', streetAddress: 'S' },
          paymentMethod: PaymentMethod.COD,
        },
        user,
      ),
    ).rejects.toThrow(BadRequestException);

    // TC30: return after 7 days -> 400
    orderRepo.findById.mockResolvedValueOnce({
      _id: new Types.ObjectId(),
      user: userId,
      orderStatus: OrderStatus.DELIVERED,
      deliveredAt: new Date(Date.now() - 8 * 86_400_000),
    } as never);
    await expect(
      returnSvc.requestOrderReturn(new Types.ObjectId().toHexString(), userId.toHexString(), { reason: 'Loi' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('TC13 & TC20–TC26: Analytics endpoints + RBAC & Auth guards (401/403)', async () => {
    // TC20, TC21, TC22
    const analyticsRepo = createAnalyticsRepoMock();

    const rev = new RevenueAnalyticsService(analyticsRepo);
    const stock = new StockAnalyticsService(analyticsRepo as never, analyticsRepo);
    expect((await stock.getDashboardOverview()).kpis).toBeDefined();
    expect((await rev.getChartData({ period: AnalyticsPeriod.MONTH })).chartData).toEqual([]);
    expect(await stock.getLowStockProducts(5, 10)).toHaveLength(1);

    // TC23 & TC24: RolesGuard
    const reflector = new Reflector();
    const rolesGuard = new RolesGuard(reflector);
    expect(() =>
      rolesGuard.canActivate({
        getHandler: () => AnalyticsControllerRef.prototype.getDashboardOverview,
        getClass: () => AnalyticsControllerRef,
        switchToHttp: () => ({ getRequest: () => ({ user: { role: AccountRole.USER } }) }),
      } as unknown as ExecutionContext),
    ).toThrow(ForbiddenException);

    expect(() =>
      rolesGuard.canActivate({
        getHandler: () => ProductAdminControllerRef.prototype.createProduct,
        getClass: () => ProductAdminControllerRef,
        switchToHttp: () => ({ getRequest: () => ({ user: { role: AccountRole.STAFF } }) }),
      } as unknown as ExecutionContext),
    ).toThrow(ForbiddenException);

    // TC13, TC25 & TC26: JwtAuthGuard missing/invalid token -> 401
    const jwtGuard = new JwtAuthGuardCtor(
      { verifyAsync: jest.fn().mockRejectedValue(new Error('invalid') as never) } as unknown as JwtService,
      { get: jest.fn().mockReturnValue('secret') } as unknown as ConfigService,
      { findById: jest.fn() } as never,
    );

    await expect(
      jwtGuard.canActivate({
        switchToHttp: () => ({ getRequest: () => ({ headers: {} }) }),
      } as unknown as ExecutionContext),
    ).rejects.toThrow(UnauthorizedException);

    await expect(
      jwtGuard.canActivate({
        switchToHttp: () => ({ getRequest: () => ({ headers: { authorization: 'Bearer bad.token' } }) }),
      } as unknown as ExecutionContext),
    ).rejects.toThrow(UnauthorizedException);
  });
});
