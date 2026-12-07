import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PipelineStage, Types } from 'mongoose';
import { Order, OrderStatus } from '../../sales/order/schemas/order.schema';

@Injectable()
export class AnalyticsRepository {
  constructor(
    @InjectModel(Order.name)
    private readonly orderModel: Model<Order>,
  ) {}

  private buildDeliveredMatch(
    startDate: Date,
    endDate: Date,
    branchId?: string,
  ): Record<string, unknown> {
    const match: Record<string, unknown> = {
      orderStatus: OrderStatus.DELIVERED,
      deliveredAt: { $gte: startDate, $lte: endDate },
      isDelivered: true,
    };
    if (branchId && Types.ObjectId.isValid(branchId)) {
      match.branch = new Types.ObjectId(branchId);
    }
    return match;
  }

  async aggregateRevenueSummary(startDate: Date, endDate: Date, branchId?: string) {
    const matchStage = this.buildDeliveredMatch(startDate, endDate, branchId);
    return this.orderModel
      .aggregate<{
        totalRevenue: number;
        totalOrders: number;
        totalProductsSold: number;
        totalProfit: number;
      }>([
        { $match: matchStage },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: '$totalPrice' },
            totalOrders: { $sum: 1 },
            totalProductsSold: { $sum: { $sum: '$orderItems.qty' } },
            totalProfit: {
              $sum: {
                $sum: {
                  $map: {
                    input: '$orderItems',
                    as: 'item',
                    in: {
                      $multiply: [
                        { $subtract: ['$$item.price', { $ifNull: ['$$item.importPrice', 0] }] },
                        '$$item.qty',
                      ],
                    },
                  },
                },
              },
            },
          },
        },
      ])
      .exec();
  }

  async aggregateChartData(
    startDate: Date,
    endDate: Date,
    granularity: 'hour' | 'day' | 'month',
    branchId?: string,
  ) {
    const matchStage = this.buildDeliveredMatch(startDate, endDate, branchId);
    const groupId: Record<string, unknown> = {
      year: { $year: { date: '$deliveredAt', timezone: '+07:00' } },
      month: { $month: { date: '$deliveredAt', timezone: '+07:00' } },
    };
    if (granularity === 'hour' || granularity === 'day') {
      groupId.day = { $dayOfMonth: { date: '$deliveredAt', timezone: '+07:00' } };
    }
    if (granularity === 'hour') {
      groupId.hour = { $hour: { date: '$deliveredAt', timezone: '+07:00' } };
    }

    return this.orderModel
      .aggregate<{
        _id: { year: number; month: number; day?: number; hour?: number };
        totalRevenue: number;
        totalOrders: number;
        totalProductsSold: number;
        totalProfit: number;
      }>([
        { $match: matchStage },
        {
          $group: {
            _id: groupId,
            totalRevenue: { $sum: '$totalPrice' },
            totalOrders: { $sum: 1 },
            totalProductsSold: { $sum: { $sum: '$orderItems.qty' } },
            totalProfit: {
              $sum: {
                $sum: {
                  $map: {
                    input: '$orderItems',
                    as: 'item',
                    in: {
                      $multiply: [
                        { $subtract: ['$$item.price', { $ifNull: ['$$item.importPrice', 0] }] },
                        '$$item.qty',
                      ],
                    },
                  },
                },
              },
            },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1, '_id.hour': 1 } },
      ])
      .exec();
  }

  async aggregateOrderStatusSummary(branchId?: string) {
    const matchStage: Record<string, unknown> = {};
    if (branchId && Types.ObjectId.isValid(branchId)) {
      matchStage.branch = new Types.ObjectId(branchId);
    }
    return this.orderModel
      .aggregate<{ _id: string; count: number }>([
        { $match: matchStage },
        { $group: { _id: '$orderStatus', count: { $sum: 1 } } },
      ])
      .exec();
  }

  async aggregateBranchRanking(startDate: Date, endDate: Date, limit: number) {
    return this.orderModel
      .aggregate<{
        _id: Types.ObjectId;
        totalRevenue: number;
        totalOrders: number;
        totalProductsSold: number;
        branchName: string;
        kpiPercent: number;
      }>([
        { $match: this.buildDeliveredMatch(startDate, endDate) },
        {
          $group: {
            _id: '$branch',
            totalRevenue: { $sum: '$totalPrice' },
            totalOrders: { $sum: 1 },
            totalProductsSold: { $sum: { $sum: '$orderItems.qty' } },
          },
        },
        { $sort: { totalRevenue: -1 } },
        { $limit: limit },
        {
          $lookup: {
            from: 'branches',
            localField: '_id',
            foreignField: '_id',
            as: 'branchInfo',
          },
        },
        {
          $addFields: {
            branchName: { $ifNull: [{ $arrayElemAt: ['$branchInfo.name', 0] }, 'Unknown'] },
            kpiPercent: 0,
          },
        },
        { $project: { branchInfo: 0 } },
      ])
      .exec();
  }

  async aggregateBestSellingProducts(params: {
    startDate: Date;
    endDate: Date;
    branchId?: string;
    limit: number;
    sortField: 'totalSold' | 'totalRevenue' | 'totalProfit';
  }) {
    const matchStage = this.buildDeliveredMatch(params.startDate, params.endDate, params.branchId);
    const pipeline: PipelineStage[] = [
      { $match: matchStage },
      { $unwind: '$orderItems' },
      {
        $group: {
          _id: '$orderItems.product',
          name: { $first: '$orderItems.name' },
          totalSold: { $sum: '$orderItems.qty' },
          totalRevenue: { $sum: { $multiply: ['$orderItems.price', '$orderItems.qty'] } },
          totalProfit: {
            $sum: {
              $multiply: [
                { $subtract: ['$orderItems.price', { $ifNull: ['$orderItems.importPrice', 0] }] },
                '$orderItems.qty',
              ],
            },
          },
        },
      },
      { $sort: { [params.sortField]: -1 } },
      { $limit: params.limit },
      {
        $lookup: {
          from: 'products',
          localField: '_id',
          foreignField: '_id',
          as: 'productInfo',
        },
      },
      {
        $addFields: {
          productName: { $ifNull: [{ $arrayElemAt: ['$productInfo.name', 0] }, '$name'] },
          category: { $ifNull: [{ $arrayElemAt: ['$productInfo.category', 0] }, 'Chưa phân loại'] },
          image: { $ifNull: [{ $arrayElemAt: ['$productInfo.images.url', 0] }, null] },
        },
      },
      { $project: { productInfo: 0 } },
    ];
    return this.orderModel.aggregate(pipeline).exec();
  }
}
