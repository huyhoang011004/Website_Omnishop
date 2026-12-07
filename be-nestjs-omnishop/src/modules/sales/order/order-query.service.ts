import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { MAX_PAGINATION_LIMIT } from '../../../common/repositories/base.repository';
import { AccountRepository } from '../../auth-user/account/repositories/account.repository';
import { Account, AccountRole } from '../../auth-user/account/schemas/account.schema';
import { CheckoutPreviewDto, QueryOrdersDto } from './dto/order.dto';
import { OrderPricingService } from './order-pricing.service';
import { OrderRepository } from './repositories/order.repository';
import { Order } from './schemas/order.schema';

@Injectable()
export class OrderQueryService {
  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly orderPricingService: OrderPricingService,
    private readonly accountRepository: AccountRepository,
  ) {}

  async getMyOrders(userId: string): Promise<Order[]> {
    return this.orderRepository.findByUserIdPopulated(userId);
  }

  async getAllOrders(
    query: QueryOrdersDto,
    scopedBranchId?: string,
  ): Promise<{ items: Order[]; total: number; page: number; limit: number }> {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(MAX_PAGINATION_LIMIT, Math.max(1, query.limit ?? 20));
    const effectiveBranchId = scopedBranchId || query.branchId;

    const { items, total } = await this.orderRepository.findAllPaginated({
      page,
      limit,
      status: query.status,
      branchId: effectiveBranchId,
    });

    return { items, total, page, limit };
  }

  async searchOrders(q: string | undefined, user: Account) {
    if (!q || !q.trim()) {
      return [];
    }

    const searchKey = q.trim();
    const isPhoneNumber = /^\d+$/.test(searchKey) && searchKey.length >= 9 && searchKey.length <= 11;
    const isValidObjectId = Types.ObjectId.isValid(searchKey);

    let queryCondition: Record<string, unknown> = {};
    if (isPhoneNumber) {
      queryCondition = { 'shippingAddress.phone': searchKey };
    } else if (isValidObjectId) {
      queryCondition = { _id: new Types.ObjectId(searchKey) };
    } else {
      return [];
    }

    if (user.role === AccountRole.USER) {
      queryCondition.user = user._id;
    } else if (user.role === AccountRole.BRANCH_MANAGER || user.role === AccountRole.STAFF) {
      if (!user.assignedBranch) {
        throw new ForbiddenException('Tài khoản chưa được gán chi nhánh quản lý');
      }
      queryCondition.branch = user.assignedBranch;
    }

    const orders = await this.orderRepository.searchOrders(queryCondition, 5);
    return orders.map((order) => {
      const firstItemName = order.orderItems?.[0]?.name || 'Đơn hàng';
      const itemCount = order.orderItems?.length || 0;
      const summary =
        itemCount > 1 ? `${firstItemName} (và ${itemCount - 1} sản phẩm khác)` : firstItemName;

      return {
        _id: order._id,
        code: String(order._id).slice(-6).toUpperCase(),
        fullId: order._id,
        customerName: order.shippingAddress?.fullName,
        totalPrice: order.totalPrice,
        status: order.orderStatus,
        summary,
        type: 'order',
      };
    });
  }

  async trackOrderPublic(orderId: string, phone: string) {
    if (!orderId || !phone) {
      throw new BadRequestException('Vui lòng cung cấp đầy đủ Mã đơn hàng và Số điện thoại');
    }
    if (!Types.ObjectId.isValid(orderId)) {
      throw new BadRequestException('Mã đơn hàng không đúng định dạng');
    }

    const order = await this.orderRepository.trackOrder(orderId, phone);
    if (!order) {
      throw new NotFoundException('Thông tin tra cứu không chính xác hoặc đơn hàng không tồn tại');
    }

    return {
      orderId: order._id,
      status: order.orderStatus,
      isPaid: order.isPaid,
      createdAt: order.createdAt,
    };
  }

  async checkoutPreview(userId: string, dto: CheckoutPreviewDto) {
    const userProfile = await this.accountRepository.findById(userId);
    const defaultAddress =
      userProfile?.address?.find((addr) => addr.isDefault) || userProfile?.address?.[0];

    const shippingAddress = {
      fullName: userProfile?.name || '',
      phone: userProfile?.phone || '',
      province: defaultAddress?.province || '',
      district: defaultAddress?.district || '',
      ward: defaultAddress?.ward || '',
      streetAddress: defaultAddress?.streetAddress || '',
    };

    const pricing = await this.orderPricingService.calculateOrderPricing({
      items: dto.orderItems,
      user: userProfile ?? undefined,
    });

    return {
      shippingAddress,
      orderItems: pricing.orderItems.map(
        ({ flashSaleId: _fs, flashSaleStock: _fsStock, importPrice: _imp, ...rest }) => rest,
      ),
      itemsPrice: pricing.itemsPrice,
      shippingPrice: pricing.shippingPrice,
      totalPrice: pricing.totalPrice,
    };
  }
}
