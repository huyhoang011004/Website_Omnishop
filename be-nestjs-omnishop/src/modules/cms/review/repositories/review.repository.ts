import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { BaseRepository, PaginatedResult } from '../../../../common/repositories/base.repository';
import { Review } from '../schemas/review.schema';

export interface OrderRecord {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  orderStatus: string;
  deliveredAt?: Date | string | null;
}

@Injectable()
export class ReviewRepository extends BaseRepository<Review> {
  constructor(
    @InjectModel(Review.name)
    private readonly reviewModel: Model<Review>,
  ) {
    super(reviewModel);
  }

  async productExists(productId: string): Promise<boolean> {
    if (!Types.ObjectId.isValid(productId)) {
      return false;
    }
    const doc = await this.reviewModel.db
      .collection('products')
      .findOne({ _id: new Types.ObjectId(productId) }, { projection: { _id: 1 } });
    return doc !== null;
  }

  async findOrderById(orderId: string): Promise<OrderRecord | null> {
    if (!Types.ObjectId.isValid(orderId)) {
      return null;
    }
    const doc = await this.reviewModel.db
      .collection('orders')
      .findOne(
        { _id: new Types.ObjectId(orderId) },
        { projection: { _id: 1, user: 1, orderStatus: 1, deliveredAt: 1 } },
      );
    return doc as OrderRecord | null;
  }

  async findExistingRootReview(
    orderId: string,
    productId: string,
    userId: string,
  ): Promise<Review | null> {
    return this.findOne({
      order: new Types.ObjectId(orderId),
      product: new Types.ObjectId(productId),
      user: new Types.ObjectId(userId),
      parentId: null,
    });
  }

  async findRootReviewsByProduct(
    productId: string,
    page: number,
    limit: number,
  ): Promise<PaginatedResult<Review>> {
    return this.paginate({
      filter: {
        product: new Types.ObjectId(productId),
        parentId: null,
        isApproved: true,
      },
      page,
      limit,
      sort: { createdAt: -1 },
      populate: { path: 'user', select: 'name avatar' },
    });
  }

  async findRepliesByParentIds(parentIds: Types.ObjectId[]): Promise<Review[]> {
    if (parentIds.length === 0) {
      return [];
    }
    return this.findMany(
      { parentId: { $in: parentIds }, isApproved: true },
      {
        populate: { path: 'user', select: 'name avatar role' },
        sort: { createdAt: 1 },
      },
    );
  }

  async findRootReviewsByOrder(orderId: string, userId: string): Promise<Review[]> {
    return this.findMany({
      order: new Types.ObjectId(orderId),
      user: new Types.ObjectId(userId),
      parentId: null,
    });
  }

  async recalculateProductRatings(
    productId: Types.ObjectId,
  ): Promise<{ ratingsCount: number; ratingsAverage: number }> {
    const stats = await this.reviewModel.aggregate<{
      _id: Types.ObjectId;
      nRating: number;
      avgRating: number;
    }>([
      {
        $match: {
          product: productId,
          parentId: null,
          isApproved: true,
        },
      },
      {
        $group: {
          _id: '$product',
          nRating: { $sum: 1 },
          avgRating: { $avg: '$rating' },
        },
      },
    ]);

    const ratingsCount = stats.length > 0 ? stats[0].nRating : 0;
    const ratingsAverage =
      stats.length > 0 ? Math.round(stats[0].avgRating * 10) / 10 : 0;

    await this.reviewModel.db.collection('products').updateOne(
      { _id: productId },
      { $set: { ratingsCount, ratingsAverage } },
    );

    return { ratingsCount, ratingsAverage };
  }
}
