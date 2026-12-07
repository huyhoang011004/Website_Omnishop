import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Order, OrderStatus } from '../../sales/order/schemas/order.schema';

@Injectable()
export class StockAnalyticsRepository {
  constructor(
    @InjectModel(Order.name)
    private readonly orderModel: Model<Order>,
  ) {}

  async aggregateLowStockProducts(threshold: number, limit: number, branchId?: string) {
    const match: Record<string, unknown> = { stock: { $gt: 0, $lte: threshold } };
    if (branchId && Types.ObjectId.isValid(branchId)) {
      match.branch = new Types.ObjectId(branchId);
    }
    return this.orderModel.db
      .collection('inventories')
      .aggregate([
        { $match: match },
        { $sort: { stock: 1 } },
        { $limit: limit },
        { $lookup: { from: 'products', localField: 'product', foreignField: '_id', as: 'productInfo' } },
        { $lookup: { from: 'branches', localField: 'branch', foreignField: '_id', as: 'branchInfo' } },
        {
          $addFields: {
            productName: { $ifNull: [{ $arrayElemAt: ['$productInfo.name', 0] }, 'Unknown'] },
            productImage: { $ifNull: [{ $arrayElemAt: ['$productInfo.images.url', 0] }, null] },
            branchName: { $ifNull: [{ $arrayElemAt: ['$branchInfo.name', 0] }, 'Unknown'] },
          },
        },
        { $project: { productInfo: 0, branchInfo: 0 } },
      ])
      .toArray();
  }

  async aggregateOldStockProducts(cutoffDate: Date, now: Date, limit: number, branchId?: string) {
    const match: Record<string, unknown> = { updatedAt: { $lte: cutoffDate }, stock: { $gt: 0 } };
    if (branchId && Types.ObjectId.isValid(branchId)) {
      match.branch = new Types.ObjectId(branchId);
    }
    return this.orderModel.db
      .collection('inventories')
      .aggregate([
        { $match: match },
        { $sort: { updatedAt: 1 } },
        { $limit: limit },
        { $lookup: { from: 'products', localField: 'product', foreignField: '_id', as: 'productInfo' } },
        {
          $addFields: {
            productName: { $ifNull: [{ $arrayElemAt: ['$productInfo.name', 0] }, 'Unknown'] },
            daysInStock: {
              $floor: { $divide: [{ $subtract: [now, '$updatedAt'] }, 86_400_000] },
            },
          },
        },
        { $project: { productInfo: 0 } },
      ])
      .toArray();
  }

  async aggregateDashboardOrders(
    todayStart: Date,
    todayEnd: Date,
    yesterdayStart: Date,
    yesterdayEnd: Date,
    branchId?: string,
  ) {
    const branchFilter: Record<string, unknown> =
      branchId && Types.ObjectId.isValid(branchId) ? { branch: new Types.ObjectId(branchId) } : {};

    const [todayAgg, yesterdayAgg, topVoucherAgg, channelsAgg, recentOrders, branchSpeedAgg] =
      await Promise.all([
        this.orderModel
          .aggregate<{ total: number; cancelled: number; revenue: number; voucherCount: number }>([
            { $match: { createdAt: { $gte: todayStart, $lte: todayEnd }, ...branchFilter } },
            {
              $group: {
                _id: null,
                total: { $sum: 1 },
                cancelled: { $sum: { $cond: [{ $eq: ['$orderStatus', OrderStatus.CANCELLED] }, 1, 0] } },
                revenue: {
                  $sum: {
                    $cond: [
                      { $and: [{ $eq: ['$orderStatus', OrderStatus.DELIVERED] }, { $eq: ['$isDelivered', true] }] },
                      '$totalPrice',
                      0,
                    ],
                  },
                },
                voucherCount: { $sum: { $cond: [{ $ne: ['$appliedVoucher', null] }, 1, 0] } },
              },
            },
          ])
          .exec(),
        this.orderModel
          .aggregate<{ total: number; cancelled: number }>([
            { $match: { createdAt: { $gte: yesterdayStart, $lte: yesterdayEnd }, ...branchFilter } },
            {
              $group: {
                _id: null,
                total: { $sum: 1 },
                cancelled: { $sum: { $cond: [{ $eq: ['$orderStatus', OrderStatus.CANCELLED] }, 1, 0] } },
              },
            },
          ])
          .exec(),
        this.orderModel
          .aggregate<{ _id: string; count: number }>([
            {
              $match: {
                createdAt: { $gte: todayStart, $lte: todayEnd },
                appliedVoucher: { $nin: [null, ''] },
                ...branchFilter,
              },
            },
            { $group: { _id: '$appliedVoucher', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 1 },
          ])
          .exec(),
        this.orderModel
          .aggregate<{ _id: string; count: number }>([
            { $match: { createdAt: { $gte: todayStart, $lte: todayEnd }, ...branchFilter } },
            { $group: { _id: '$paymentMethod', count: { $sum: 1 } } },
          ])
          .exec(),
        this.orderModel
          .find(branchFilter)
          .sort({ createdAt: -1 })
          .limit(5)
          .populate('user', 'name')
          .lean()
          .exec(),
        this.orderModel
          .aggregate<{ _id: Types.ObjectId; avgProcessingTime: number; branchName: string }>([
            {
              $match: {
                orderStatus: OrderStatus.DELIVERED,
                deliveredAt: { $gte: todayStart, $lte: todayEnd, $ne: null },
                createdAt: { $ne: null },
                isDelivered: true,
                ...branchFilter,
              },
            },
            {
              $group: {
                _id: '$branch',
                avgProcessingTime: {
                  $avg: { $divide: [{ $subtract: ['$deliveredAt', '$createdAt'] }, 60_000] },
                },
              },
            },
            { $sort: { avgProcessingTime: 1 } },
            { $limit: 5 },
            { $lookup: { from: 'branches', localField: '_id', foreignField: '_id', as: 'branchInfo' } },
            { $addFields: { branchName: { $ifNull: [{ $arrayElemAt: ['$branchInfo.name', 0] }, 'Unknown'] } } },
            { $project: { branchInfo: 0 } },
          ])
          .exec(),
      ]);

    return { todayAgg, yesterdayAgg, topVoucherAgg, channelsAgg, recentOrders, branchSpeedAgg };
  }

  async aggregateDashboardInventoryAndVouchers(now: Date, oldStockCutoff: Date, branchId?: string) {
    const branchFilter: Record<string, unknown> =
      branchId && Types.ObjectId.isValid(branchId) ? { branch: new Types.ObjectId(branchId) } : {};
    const inventories = this.orderModel.db.collection('inventories');
    const threeDaysLater = new Date(now.getTime() + 3 * 86_400_000);

    const [stockAgg, oldStockCount, expiringVouchers] = await Promise.all([
      inventories
        .aggregate<{ inStock: number; lowStock: number; outOfStock: number }>([
          { $match: branchFilter },
          {
            $group: {
              _id: null,
              inStock: { $sum: { $cond: [{ $gt: ['$stock', 5] }, 1, 0] } },
              lowStock: { $sum: { $cond: [{ $and: [{ $gte: ['$stock', 1] }, { $lte: ['$stock', 5] }] }, 1, 0] } },
              outOfStock: { $sum: { $cond: [{ $eq: ['$stock', 0] }, 1, 0] } },
            },
          },
        ])
        .toArray(),
      inventories.countDocuments({
        updatedAt: { $lte: oldStockCutoff },
        stock: { $gt: 0 },
        ...branchFilter,
      }),
      this.orderModel.db
        .collection('vouchers')
        .find({ isActive: true, expiryDate: { $gte: now, $lte: threeDaysLater } })
        .sort({ expiryDate: 1 })
        .limit(3)
        .toArray(),
    ]);

    return { stockAgg, oldStockCount, expiringVouchers };
  }
}
