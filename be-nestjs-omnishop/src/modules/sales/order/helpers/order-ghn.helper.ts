import { BadRequestException, ForbiddenException, Logger } from '@nestjs/common';
import { Types } from 'mongoose';
import { GhnService } from '../../../fulfillment/ghn/ghn.service';
import { Account, AccountRole } from '../../../auth-user/account/schemas/account.schema';
import { Order, OrderStatus } from '../schemas/order.schema';

export const LEGACY_STATUS_MAP: Record<string, OrderStatus> = {
  'Đang xử lý': OrderStatus.PENDING,
  'Đã xác nhận': OrderStatus.PICKUP,
  'Đang giao hàng': OrderStatus.SHIPPING,
  'Đã hoàn thành': OrderStatus.DELIVERED,
};

export const ALLOWED_TRANSITIONS: Record<string, OrderStatus[]> = {
  [OrderStatus.PENDING]: [OrderStatus.PICKUP],
  [OrderStatus.PICKUP]: [OrderStatus.SHIPPING],
  [OrderStatus.SHIPPING]: [OrderStatus.DELIVERED],
};

export function assertCanCancelOrder(order: Order, user: Account): void {
  const isOwner = String(order.user) === String(user._id);
  const isAdmin = user.role === AccountRole.ADMIN;
  const isBranchStaff =
    (user.role === AccountRole.BRANCH_MANAGER || user.role === AccountRole.STAFF) &&
    user.assignedBranch &&
    String(order.branch) === String(user.assignedBranch);

  if (!isOwner && !isAdmin && !isBranchStaff) {
    throw new ForbiddenException('Bạn không có quyền hủy đơn hàng này');
  }
}

export function assertCanReturnOrder(order: Order, userId: string, maxDaysMs: number): void {
  if (String(order.user) !== userId) {
    throw new ForbiddenException('Bạn không có quyền yêu cầu trả hàng cho đơn này');
  }
  if (order.orderStatus !== OrderStatus.DELIVERED) {
    throw new BadRequestException('Chỉ có thể trả hàng cho đơn hàng đã giao thành công');
  }
  if (order.deliveredAt && Date.now() - new Date(order.deliveredAt).getTime() > maxDaysMs) {
    throw new BadRequestException(
      'Đã quá thời hạn 7 ngày kể từ khi nhận hàng để yêu cầu trả hàng',
    );
  }
}

export function assertOrderBranchScope(branchField: unknown, scopedBranchId?: string): void {
  if (!scopedBranchId) return;
  const branchId =
    branchField && typeof branchField === 'object' && '_id' in branchField
      ? String((branchField as { _id: Types.ObjectId })._id)
      : String(branchField);
  if (branchId !== scopedBranchId) {
    throw new ForbiddenException('Bạn không có quyền thao tác đơn hàng của chi nhánh khác');
  }
}

export async function tryCreateGhnShippingOrder(
  ghnService: GhnService,
  order: Order,
  updateSet: Record<string, unknown>,
  logger: Logger,
): Promise<void> {
  try {
    const branchObj = order.branch as unknown as {
      ghnDistrictId?: number;
      name?: string;
      phone?: string;
      address?: string;
    };
    if (!branchObj?.ghnDistrictId || branchObj.ghnDistrictId <= 0) {
      return;
    }

    const ghnResult = await ghnService.createShippingOrder(
      {
        _id: String(order._id),
        shippingAddress: order.shippingAddress,
        totalPrice: order.totalPrice,
        orderItems: order.orderItems.map((i) => ({ name: i.name, qty: i.qty, price: i.price })),
      },
      {
        name: branchObj.name ?? '',
        phone: branchObj.phone,
        address: branchObj.address,
      },
    );

    if (ghnResult.success && ghnResult.orderCode) {
      updateSet.ghnOrderCode = ghnResult.orderCode;
      updateSet.ghnOrderId = ghnResult.orderId ?? null;
      updateSet.ghnExpectedDeliveryTime = ghnResult.expectedDeliveryTime ?? '';
    }
  } catch (error) {
    logger.error('Lỗi tạo vận đơn GHN (không block chuyển trạng thái):', error);
  }
}
