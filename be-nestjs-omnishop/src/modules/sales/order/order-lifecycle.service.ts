import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';
import { Account } from '../../auth-user/account/schemas/account.schema';
import { FlashSaleRepository } from '../../catalog/flash-sale/repositories/flash-sale.repository';
import { BranchRepository } from '../../fulfillment/branch/repositories/branch.repository';
import { GhnService } from '../../fulfillment/ghn/ghn.service';
import { InventoryRepository } from '../../fulfillment/inventory/repositories/inventory.repository';
import { CartRepository } from '../cart/repositories/cart.repository';
import { VoucherRepository } from '../voucher/repositories/voucher.repository';
import {
  CreateOrderDto,
  MarkOrderPaidDto,
  UpdateOrderStatusDto,
} from './dto/order.dto';
import {
  ALLOWED_TRANSITIONS,
  assertCanCancelOrder,
  assertOrderBranchScope,
  LEGACY_STATUS_MAP,
  tryCreateGhnShippingOrder,
} from './helpers/order-ghn.helper';
import { OrderPricingService } from './order-pricing.service';
import { OrderRepository } from './repositories/order.repository';
import { Order, OrderStatus, PaymentMethod } from './schemas/order.schema';

function normalizeStatus(status?: string): OrderStatus {
  if (!status) return OrderStatus.PENDING;
  return LEGACY_STATUS_MAP[status] ?? (status as OrderStatus);
}

@Injectable()
export class OrderLifecycleService {
  private readonly logger = new Logger(OrderLifecycleService.name);

  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly orderPricingService: OrderPricingService,
    private readonly inventoryRepository: InventoryRepository,
    private readonly flashSaleRepository: FlashSaleRepository,
    private readonly voucherRepository: VoucherRepository,
    private readonly cartRepository: CartRepository,
    private readonly branchRepository: BranchRepository,
    private readonly ghnService: GhnService,
  ) {}

  async createOrder(dto: CreateOrderDto, user: Account): Promise<Order> {
    const branchConfig = await this.orderRepository.getMultiBranchConfig();
    const resolvedBranchId =
      dto.branchId || (!branchConfig.multiBranchEnabled ? branchConfig.defaultBranchId : null);

    if (!resolvedBranchId || !Types.ObjectId.isValid(resolvedBranchId)) {
      throw new BadRequestException('Vui lòng chọn chi nhánh nhận hàng!');
    }

    const branchObjectId = new Types.ObjectId(resolvedBranchId);
    const session = await this.orderRepository.startSession();
    session.startTransaction();

    try {
      const pricing = await this.orderPricingService.calculateOrderPricing({
        items: dto.orderItems,
        user,
        appliedVoucher: dto.appliedVoucher,
        useTradeIn: dto.useTradeIn,
        session,
      });

      for (const item of pricing.orderItems) {
        const decremented = await this.inventoryRepository.decrementStockIfAvailable(
          item.product,
          item.sku ?? '',
          branchObjectId,
          item.qty,
          session,
        );
        if (!decremented) {
          throw new BadRequestException(
            `Sản phẩm "${item.name}" có phiên bản hoặc số lượng không đủ trong kho tại chi nhánh đã chọn, vui lòng kiểm tra lại!`,
          );
        }

        if (item.flashSaleId) {
          const fsUpdated = await this.flashSaleRepository.incrementSoldCountIfAvailable(
            item.flashSaleId,
            item.product,
            item.qty,
            item.flashSaleStock ?? 0,
            session,
          );
          if (!fsUpdated) {
            throw new BadRequestException(`Sản phẩm "${item.name}" đã hết suất Flash Sale!`);
          }
        }
      }

      if (pricing.appliedVoucher) {
        const voucherUpdated = await this.voucherRepository.incrementUsedCountIfAvailable(
          pricing.appliedVoucher,
          session,
        );
        if (!voucherUpdated) {
          throw new BadRequestException('Mã giảm giá đã hết lượt sử dụng.');
        }
        if (pricing.voucherMaxUsagePerUser) {
          const userUsageOk = await this.voucherRepository.incrementUserUsageIfAvailable(
            pricing.appliedVoucher,
            String(user._id),
            pricing.voucherMaxUsagePerUser,
            session,
          );
          if (!userUsageOk) {
            throw new BadRequestException(
              `Bạn đã sử dụng mã này ${pricing.voucherMaxUsagePerUser} lần`,
            );
          }
        }
      }

      const branchInfo = await this.branchRepository.findById(resolvedBranchId);
      const orderPayload: Partial<Order> = {
        user: user._id,
        branch: branchObjectId,
        deliveryBranch: branchInfo
          ? { name: branchInfo.name, address: branchInfo.address, phone: branchInfo.phone }
          : undefined,
        orderItems: pricing.orderItems.map(
          ({ flashSaleId: _fs, flashSaleStock: _fsStock, ...rest }) => rest,
        ),
        shippingAddress: dto.shippingAddress,
        paymentMethod: dto.paymentMethod,
        itemsPrice: pricing.itemsPrice,
        discountDMember: pricing.discountDMember,
        tradeInBonus: pricing.tradeInBonus,
        appliedVoucher: pricing.appliedVoucher,
        discountVoucher: pricing.discountVoucher,
        shippingPrice: pricing.shippingPrice,
        totalPrice: pricing.totalPrice,
      };

      const createdOrder = await this.orderRepository.createWithSession(orderPayload, session);
      await this.cartRepository.pullOrderedItems(
        String(user._id),
        pricing.orderItems.map((i) => ({ product: i.product, variantId: i.variantId })),
        session,
      );

      await session.commitTransaction();
      return createdOrder;
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  async cancelOrder(orderId: string, user: Account): Promise<{ message: string }> {
    const order = await this.orderRepository.findById(orderId);
    if (!order) {
      throw new NotFoundException('Không tìm thấy đơn hàng');
    }

    assertCanCancelOrder(order, user);

    const session = await this.orderRepository.startSession();
    session.startTransaction();

    try {
      const cancelled = await this.orderRepository.atomicCancelOrder(orderId, session);
      if (!cancelled) {
        throw new BadRequestException('Không thể hủy đơn hàng đã xác nhận hoặc đang giao');
      }

      for (const item of order.orderItems ?? []) {
        if (item.sku) {
          await this.inventoryRepository.incrementStock(
            item.product,
            item.sku,
            order.branch,
            item.qty,
            session,
          );
        }
      }

      if (order.appliedVoucher) {
        await this.voucherRepository.decrementUsedCount(order.appliedVoucher, session);
        await this.voucherRepository.decrementUserUsage(
          order.appliedVoucher,
          String(order.user),
          session,
        );
      }

      await session.commitTransaction();
      return { message: 'Đã hủy đơn hàng và hoàn tồn kho' };
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  async updateOrderStatus(
    orderId: string,
    dto: UpdateOrderStatusDto,
    scopedBranchId?: string,
  ): Promise<Order> {
    const order = await this.orderRepository.findByIdPopulatedBranch(orderId);
    if (!order) {
      throw new NotFoundException('Đơn hàng không tồn tại');
    }

    assertOrderBranchScope(order.branch, scopedBranchId);
    const currentStatus = normalizeStatus(order.orderStatus);
    if (!ALLOWED_TRANSITIONS[currentStatus]?.includes(dto.status)) {
      throw new BadRequestException('Không thể chuyển trạng thái đơn hàng theo bước này');
    }

    const updateSet: Record<string, unknown> = { orderStatus: dto.status };
    if (currentStatus === OrderStatus.PICKUP && dto.status === OrderStatus.SHIPPING) {
      await tryCreateGhnShippingOrder(this.ghnService, order, updateSet, this.logger);
    }

    if (dto.status === OrderStatus.DELIVERED) {
      updateSet.isDelivered = true;
      updateSet.deliveredAt = new Date();
      if (order.paymentMethod === PaymentMethod.COD && !order.isPaid) {
        updateSet.isPaid = true;
        updateSet.paidAt = new Date();
      }
    }

    const updated = await this.orderRepository.updateById(orderId, { $set: updateSet });
    if (!updated) {
      throw new NotFoundException('Đơn hàng không tồn tại');
    }
    return updated;
  }

  async updateOrderToDelivered(orderId: string, scopedBranchId?: string): Promise<Order> {
    return this.updateOrderStatus(orderId, { status: OrderStatus.DELIVERED }, scopedBranchId);
  }

  async updateOrderToPaid(
    orderId: string,
    dto: MarkOrderPaidDto,
    scopedBranchId?: string,
  ): Promise<Order> {
    const order = await this.orderRepository.findById(orderId);
    if (!order) {
      throw new NotFoundException('Đơn hàng không tồn tại');
    }
    assertOrderBranchScope(order.branch, scopedBranchId);
    if (order.orderStatus === OrderStatus.CANCELLED || order.orderStatus === OrderStatus.RETURNED) {
      throw new BadRequestException('Không thể xác nhận thanh toán cho đơn hàng đã hủy hoặc trả hàng');
    }

    const updated = await this.orderRepository.updateById(orderId, {
      $set: {
        isPaid: true,
        paidAt: new Date(),
        paymentResult: dto,
      },
    });
    if (!updated) {
      throw new NotFoundException('Đơn hàng không tồn tại');
    }
    return updated;
  }
}
