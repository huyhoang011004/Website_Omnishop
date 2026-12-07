import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ClientSession, Model, Types } from 'mongoose';
import { BaseRepository, MAX_PAGINATION_LIMIT } from '../../../../common/repositories/base.repository';
import { FlashSale } from '../schemas/flash-sale.schema';

@Injectable()
export class FlashSaleRepository extends BaseRepository<FlashSale> {
  constructor(
    @InjectModel(FlashSale.name)
    private readonly flashSaleModel: Model<FlashSale>,
  ) {
    super(flashSaleModel);
  }

  async findActiveSale(now: Date): Promise<FlashSale | null> {
    return (await this.flashSaleModel
      .findOne({
        startDate: { $lte: now },
        endDate: { $gte: now },
        isActive: true,
      })
      .populate({
        path: 'products.product',
        select: 'name images variants brand ratingsAverage ratingsCount tradeInBonus slug isActive',
        match: { isActive: true },
      })
      .lean()
      .exec()) as FlashSale | null;
  }

  async findPaginatedForAdmin(
    page: number,
    limit: number,
  ): Promise<{ items: FlashSale[]; total: number }> {
    const safeLimit = Math.min(MAX_PAGINATION_LIMIT, Math.max(1, limit));
    const safePage = Math.max(1, page);
    const skip = (safePage - 1) * safeLimit;

    const [items, total] = await Promise.all([
      this.flashSaleModel
        .find()
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(safeLimit)
        .populate('products.product', 'name price images')
        .lean()
        .exec() as Promise<FlashSale[]>,
      this.flashSaleModel.countDocuments().exec(),
    ]);

    return { items, total };
  }

  async findByIdPopulated(id: string): Promise<FlashSale | null> {
    return (await this.flashSaleModel
      .findById(id)
      .populate('products.product', 'name price images variants')
      .lean()
      .exec()) as FlashSale | null;
  }

  async incrementSoldCountIfAvailable(
    flashSaleId: Types.ObjectId,
    productId: Types.ObjectId,
    quantity: number,
    flashSaleStock: number,
    session?: ClientSession,
  ): Promise<FlashSale | null> {
    if (quantity <= 0 || flashSaleStock < quantity) {
      return null;
    }
    return (await this.flashSaleModel
      .findOneAndUpdate(
        {
          _id: flashSaleId,
          products: {
            $elemMatch: {
              product: productId,
              soldCount: { $lte: flashSaleStock - quantity },
            },
          },
        },
        { $inc: { 'products.$.soldCount': quantity } },
        { new: true, ...(session ? { session } : {}) },
      )
      .lean()
      .exec()) as FlashSale | null;
  }
}
