import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ClientSession, Model, Types } from 'mongoose';
import { BaseRepository } from '../../../../common/repositories/base.repository';
import { Cart, CartDocument, recalculateCartTotals } from '../schemas/cart.schema';

@Injectable()
export class CartRepository extends BaseRepository<Cart> {
  constructor(
    @InjectModel(Cart.name)
    private readonly cartModel: Model<Cart>,
  ) {
    super(cartModel);
  }

  async findDocByUserId(userId: string): Promise<CartDocument | null> {
    if (!Types.ObjectId.isValid(userId)) {
      return null;
    }
    return this.cartModel.findOne({ user: new Types.ObjectId(userId) }).exec();
  }

  async findDocPopulatedByUserId(userId: string): Promise<CartDocument | null> {
    if (!Types.ObjectId.isValid(userId)) {
      return null;
    }
    return this.cartModel
      .findOne({ user: new Types.ObjectId(userId) })
      .populate({
        path: 'items.product',
        select: 'name images category variants slug isActive',
        populate: {
          path: 'category',
          select: 'name slug',
        },
      })
      .exec();
  }

  async createForUser(
    userId: string,
    items: Cart['items'],
  ): Promise<Cart> {
    const doc = new this.cartModel({
      user: new Types.ObjectId(userId),
      items,
    });
    recalculateCartTotals(doc);
    const saved = await doc.save();
    return saved.toObject();
  }

  async saveCartDoc(doc: CartDocument): Promise<Cart> {
    recalculateCartTotals(doc);
    const saved = await doc.save();
    return saved.toObject();
  }

  async findAllAdminPopulated(): Promise<Cart[]> {
    return (await this.cartModel
      .find({})
      .populate('user', 'name email phone')
      .populate('items.product', 'name images category slug')
      .lean()
      .exec()) as Cart[];
  }

  async deleteByUserId(userId: string): Promise<Cart | null> {
    if (!Types.ObjectId.isValid(userId)) {
      return null;
    }
    return (await this.cartModel
      .findOneAndDelete({ user: new Types.ObjectId(userId) })
      .lean()
      .exec()) as Cart | null;
  }

  async pullOrderedItems(
    userId: string,
    orderedItems: Array<Types.ObjectId | { product: Types.ObjectId; variantId?: Types.ObjectId | null }>,
    session?: ClientSession,
  ): Promise<void> {
    if (!Types.ObjectId.isValid(userId) || orderedItems.length === 0) {
      return;
    }
    const cartQuery = this.cartModel.findOne({ user: new Types.ObjectId(userId) });
    if (session) {
      cartQuery.session(session);
    }
    const cartDoc = await cartQuery.exec();
    if (!cartDoc || cartDoc.items.length === 0) {
      return;
    }

    const keys = orderedItems.map((entry) =>
      entry instanceof Types.ObjectId
        ? { productId: String(entry), variantId: null as string | null }
        : {
            productId: String(entry.product),
            variantId: entry.variantId ? String(entry.variantId) : null,
          },
    );

    cartDoc.items = cartDoc.items.filter(
      (item) =>
        !keys.some(
          (k) =>
            k.productId === String(item.product) &&
            (k.variantId === null || k.variantId === String(item.variantId)),
        ),
    );
    recalculateCartTotals(cartDoc);
    await cartDoc.save(session ? { session } : undefined);
  }

  async getTotalStockBySku(sku: string): Promise<number> {
    const inventories = this.cartModel.db.collection('inventories');
    const docs = await inventories
      .aggregate<{ totalStock: number }>([
        { $match: { sku } },
        { $group: { _id: null, totalStock: { $sum: '$stock' } } },
      ])
      .toArray();
    return docs.length > 0 ? docs[0].totalStock : 0;
  }

  async getStockMaps(
    productIds: string[],
    skus: string[],
  ): Promise<{ productStockMap: Record<string, number>; skuStockMap: Record<string, number> }> {
    const inventories = this.cartModel.db.collection('inventories');
    const productStockMap: Record<string, number> = {};
    const skuStockMap: Record<string, number> = {};

    const validProductIds = productIds
      .filter((id) => Types.ObjectId.isValid(id))
      .map((id) => new Types.ObjectId(id));

    const [productDocs, skuDocs] = await Promise.all([
      validProductIds.length > 0
        ? inventories
            .aggregate<{ _id: Types.ObjectId; totalStock: number }>([
              { $match: { product: { $in: validProductIds } } },
              { $group: { _id: '$product', totalStock: { $sum: '$stock' } } },
            ])
            .toArray()
        : Promise.resolve([]),
      skus.length > 0
        ? inventories
            .aggregate<{ _id: string; totalStock: number }>([
              { $match: { sku: { $in: skus } } },
              { $group: { _id: '$sku', totalStock: { $sum: '$stock' } } },
            ])
            .toArray()
        : Promise.resolve([]),
    ]);

    for (const doc of productDocs) {
      productStockMap[doc._id.toString()] = doc.totalStock;
    }
    for (const doc of skuDocs) {
      skuStockMap[doc._id] = doc.totalStock;
    }

    return { productStockMap, skuStockMap };
  }
}
