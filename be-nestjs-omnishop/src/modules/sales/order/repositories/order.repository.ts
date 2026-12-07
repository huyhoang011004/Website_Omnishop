import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ClientSession, Model, Types } from 'mongoose';
import { BaseRepository, MAX_PAGINATION_LIMIT } from '../../../../common/repositories/base.repository';
import { Order, OrderStatus } from '../schemas/order.schema';

export interface MultiBranchConfig {
  multiBranchEnabled: boolean;
  defaultBranchId: string | null;
}

@Injectable()
export class OrderRepository extends BaseRepository<Order> {
  constructor(
    @InjectModel(Order.name)
    private readonly orderModel: Model<Order>,
  ) {
    super(orderModel);
  }

  async startSession(): Promise<ClientSession> {
    return this.orderModel.db.startSession();
  }

  async getMultiBranchConfig(): Promise<MultiBranchConfig> {
    const settingsCollection = this.orderModel.db.collection('storesettings');
    const doc = await settingsCollection.findOne<{
      multiBranchEnabled?: boolean;
      defaultBranchId?: Types.ObjectId | string | null;
    }>({});

    return {
      multiBranchEnabled: doc?.multiBranchEnabled ?? true,
      defaultBranchId: doc?.defaultBranchId ? String(doc.defaultBranchId) : null,
    };
  }

  async createWithSession(data: Partial<Order>, session?: ClientSession): Promise<Order> {
    const doc = new this.orderModel(data);
    const saved = await doc.save(session ? { session } : undefined);
    return saved.toObject();
  }

  async findByUserIdPopulated(userId: string): Promise<Order[]> {
    if (!Types.ObjectId.isValid(userId)) {
      return [];
    }
    return (await this.orderModel
      .find({ user: new Types.ObjectId(userId) })
      .populate('branch', 'name address phone')
      .populate('orderItems.product', 'variants')
      .sort({ createdAt: -1 })
      .lean()
      .exec()) as Order[];
  }

  async findAllPaginated(params: {
    page: number;
    limit: number;
    status?: string;
    branchId?: string;
  }): Promise<{ items: Order[]; total: number }> {
    const safePage = Math.max(1, Math.floor(params.page));
    const safeLimit = Math.min(MAX_PAGINATION_LIMIT, Math.max(1, Math.floor(params.limit)));
    const skip = (safePage - 1) * safeLimit;

    const filter: Record<string, unknown> = {};
    if (params.status) {
      filter.orderStatus = params.status;
    }
    if (params.branchId && Types.ObjectId.isValid(params.branchId)) {
      filter.branch = new Types.ObjectId(params.branchId);
    }

    const [items, total] = await Promise.all([
      this.orderModel
        .find(filter)
        .populate('user', 'id name')
        .populate('branch', 'name address phone')
        .populate('orderItems.product', 'variants')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(safeLimit)
        .lean()
        .exec() as Promise<Order[]>,
      this.orderModel.countDocuments(filter).exec(),
    ]);

    return { items, total };
  }

  async findByIdPopulatedBranch(id: string): Promise<Order | null> {
    if (!Types.ObjectId.isValid(id)) {
      return null;
    }
    return (await this.orderModel
      .findById(id)
      .populate('branch')
      .lean()
      .exec()) as Order | null;
  }

  async atomicCancelOrder(id: string, session?: ClientSession): Promise<Order | null> {
    return this.updateOne(
      {
        _id: new Types.ObjectId(id),
        orderStatus: { $in: [OrderStatus.PENDING, 'Đang xử lý'] },
      },
      { $set: { orderStatus: OrderStatus.CANCELLED } },
      { new: true, session },
    );
  }

  async atomicMarkPaid(
    id: string,
    paymentResult: Record<string, unknown>,
  ): Promise<Order | null> {
    return this.updateOne(
      {
        _id: new Types.ObjectId(id),
        isPaid: false,
        orderStatus: { $nin: [OrderStatus.CANCELLED, OrderStatus.RETURNED] },
      },
      {
        $set: {
          isPaid: true,
          paidAt: new Date(),
          orderStatus: OrderStatus.PICKUP,
          paymentResult,
        },
      },
      { new: true },
    );
  }

  async searchOrders(queryCondition: Record<string, unknown>, limit = 5): Promise<Order[]> {
    return (await this.orderModel
      .find(queryCondition)
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean()
      .exec()) as Order[];
  }

  async trackOrder(orderId: string, phone: string): Promise<Order | null> {
    if (!Types.ObjectId.isValid(orderId)) {
      return null;
    }
    return (await this.orderModel
      .findOne({
        _id: new Types.ObjectId(orderId),
        'shippingAddress.phone': phone.trim(),
      })
      .lean()
      .exec()) as Order | null;
  }
}
