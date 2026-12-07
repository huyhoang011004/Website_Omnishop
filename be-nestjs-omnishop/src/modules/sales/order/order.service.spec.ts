import { jest } from '@jest/globals';
import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';
import type { MediaService } from '../../../common/utils/media.service';
import { FlashSaleRepository } from '../../catalog/flash-sale/repositories/flash-sale.repository';
import { BranchRepository } from '../../fulfillment/branch/repositories/branch.repository';
import type { GhnService } from '../../fulfillment/ghn/ghn.service';
import { InventoryRepository } from '../../fulfillment/inventory/repositories/inventory.repository';
import { CartRepository } from '../cart/repositories/cart.repository';
import { VoucherRepository } from '../voucher/repositories/voucher.repository';
import type { OrderLifecycleService as OrderLifecycleType } from './order-lifecycle.service';
import { OrderPricingService } from './order-pricing.service';
import { OrderReturnService } from './order-return.service';
import { OrderRepository } from './repositories/order.repository';
import { Order, OrderStatus, PaymentMethod } from './schemas/order.schema';

jest.unstable_mockModule('@nestjs/config', () => ({
  ConfigService: class ConfigService {},
}));

let OrderLifecycleCtor: typeof OrderLifecycleType;

beforeAll(async () => {
  ({ OrderLifecycleService: OrderLifecycleCtor } = await import('./order-lifecycle.service'));
});

describe('OrderLifecycleService', () => {
  const userId = new Types.ObjectId();
  const branchId = new Types.ObjectId();
  const orderId = new Types.ObjectId().toHexString();

  let orderRepo: jest.Mocked<OrderRepository>;
  let ghnService: jest.Mocked<GhnService>;
  let service: OrderLifecycleType;
  let returnService: OrderReturnService;

  beforeEach(() => {
    orderRepo = {
      findById: jest.fn(),
      findByIdPopulatedBranch: jest.fn(),
      updateById: jest.fn(),
    } as unknown as jest.Mocked<OrderRepository>;

    ghnService = {
      createShippingOrder: jest.fn(),
    } as unknown as jest.Mocked<GhnService>;

    service = new OrderLifecycleCtor(
      orderRepo,
      {} as OrderPricingService,
      {} as InventoryRepository,
      {} as FlashSaleRepository,
      {} as VoucherRepository,
      {} as CartRepository,
      {} as BranchRepository,
      ghnService,
    );
    returnService = new OrderReturnService(orderRepo, {} as never);
  });

  it('transitions Chờ xác nhận -> Chờ lấy hàng (TC15) and blocks invalid skip Chờ xác nhận -> Đã giao (TC16)', async () => {
    orderRepo.findByIdPopulatedBranch.mockResolvedValue({
      _id: new Types.ObjectId(orderId),
      branch: branchId,
      orderStatus: OrderStatus.PENDING,
      paymentMethod: PaymentMethod.COD,
      orderItems: [],
    } as unknown as Order);

    orderRepo.updateById.mockResolvedValue({
      _id: new Types.ObjectId(orderId),
      orderStatus: OrderStatus.PICKUP,
    } as unknown as Order);

    const updated = await service.updateOrderStatus(orderId, { status: OrderStatus.PICKUP });
    expect(updated.orderStatus).toBe(OrderStatus.PICKUP);

    await expect(
      service.updateOrderStatus(orderId, { status: OrderStatus.DELIVERED }),
    ).rejects.toThrow(BadRequestException);
  });

  it('transitions Chờ lấy hàng -> Đang giao and creates GHN order without blocking if GHN fails (TC17)', async () => {
    orderRepo.findByIdPopulatedBranch.mockResolvedValue({
      _id: new Types.ObjectId(orderId),
      branch: { _id: branchId, name: 'Q1', ghnDistrictId: 1442 },
      orderStatus: OrderStatus.PICKUP,
      paymentMethod: PaymentMethod.COD,
      totalPrice: 10000000,
      shippingAddress: {
        fullName: 'A',
        phone: '0901234567',
        province: 'HCM',
        district: 'Q1',
        ward: 'P1',
        streetAddress: '123 ABC',
      },
      orderItems: [{ name: 'iPhone', qty: 1, price: 10000000 }],
    } as unknown as Order);

    ghnService.createShippingOrder.mockRejectedValue(new Error('GHN timeout'));
    orderRepo.updateById.mockResolvedValue({
      _id: new Types.ObjectId(orderId),
      orderStatus: OrderStatus.SHIPPING,
    } as unknown as Order);

    const res = await service.updateOrderStatus(orderId, { status: OrderStatus.SHIPPING });
    expect(res.orderStatus).toBe(OrderStatus.SHIPPING);
    expect(ghnService.createShippingOrder).toHaveBeenCalledTimes(1);
  });

  it('rejects return request after 7 days from deliveredAt (TC30)', async () => {
    const eightDaysAgo = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000);
    orderRepo.findById.mockResolvedValue({
      _id: new Types.ObjectId(orderId),
      user: userId,
      orderStatus: OrderStatus.DELIVERED,
      deliveredAt: eightDaysAgo,
    } as unknown as Order);

    await expect(
      returnService.requestOrderReturn(orderId, userId.toHexString(), { reason: 'Hư hỏng' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('updateOrderToDelivered enforces state machine (blocks PENDING, allows SHIPPING -> DELIVERED) (R3)', async () => {
    orderRepo.findByIdPopulatedBranch.mockResolvedValueOnce({
      _id: new Types.ObjectId(orderId),
      branch: branchId,
      orderStatus: OrderStatus.PENDING,
      paymentMethod: PaymentMethod.COD,
      orderItems: [],
    } as unknown as Order);

    await expect(service.updateOrderToDelivered(orderId)).rejects.toThrow(BadRequestException);

    orderRepo.findByIdPopulatedBranch.mockResolvedValueOnce({
      _id: new Types.ObjectId(orderId),
      branch: branchId,
      orderStatus: OrderStatus.SHIPPING,
      paymentMethod: PaymentMethod.COD,
      isPaid: false,
      orderItems: [],
    } as unknown as Order);
    orderRepo.updateById.mockResolvedValueOnce({
      _id: new Types.ObjectId(orderId),
      orderStatus: OrderStatus.DELIVERED,
      isDelivered: true,
      isPaid: true,
    } as unknown as Order);

    const delivered = await service.updateOrderToDelivered(orderId);
    expect(delivered.orderStatus).toBe(OrderStatus.DELIVERED);
    expect(delivered.isPaid).toBe(true);
  });

  it('cleans up uploaded files if return media validation fails (R6)', async () => {
    const mediaService = {
      ensureValidMedia: jest.fn<MediaService['ensureValidMedia']>().mockRejectedValueOnce(new BadRequestException('Invalid file')),
      reencodeImageInPlace: jest.fn(),
      deleteFileIfExists: jest.fn<MediaService['deleteFileIfExists']>().mockResolvedValue(undefined),
    } as unknown as MediaService;
    const returnSvc = new OrderReturnService(orderRepo, mediaService);

    orderRepo.findById.mockResolvedValueOnce({
      _id: new Types.ObjectId(orderId),
      user: userId,
      orderStatus: OrderStatus.DELIVERED,
      deliveredAt: new Date(),
    } as unknown as Order);

    await expect(
      returnSvc.requestOrderReturn(
        orderId,
        userId.toHexString(),
        { reason: 'Lỗi' },
        { returnImages: [{ path: '/tmp/fake.jpg', filename: 'fake.jpg' } as Express.Multer.File] },
      ),
    ).rejects.toThrow(BadRequestException);
    expect(mediaService.deleteFileIfExists).toHaveBeenCalledWith('/tmp/fake.jpg');
  });
});
