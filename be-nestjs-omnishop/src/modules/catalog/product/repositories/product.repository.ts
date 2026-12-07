import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ClientSession, Model, PipelineStage, Types } from 'mongoose';
import { BaseRepository, MAX_PAGINATION_LIMIT, SortOrderValue } from '../../../../common/repositories/base.repository';
import { Inventory } from '../../../fulfillment/inventory/schemas/inventory.schema';
import { Product } from '../schemas/product.schema';

export interface ProductSearchAggregateRow {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  thumbnail?: string | null;
  price?: number | null;
  oldPrice?: number | null;
  category: Types.ObjectId | { _id: Types.ObjectId; name: string; slug: string };
  variants: Product['variants'];
  brand: string;
}

export interface InitialInventoryInput {
  product: Types.ObjectId;
  sku: string;
  branch: Types.ObjectId;
  stock: number;
  lowStockThreshold: number;
}

@Injectable()
export class ProductRepository extends BaseRepository<Product> {
  constructor(
    @InjectModel(Product.name)
    private readonly productModel: Model<Product>,
    @InjectModel(Inventory.name)
    private readonly inventoryModel: Model<Inventory>,
  ) {
    super(productModel);
  }

  async findPaginatedWithRelations(
    filter: Record<string, unknown>,
    options: { page: number; limit: number; sort?: Record<string, SortOrderValue> },
  ): Promise<{ items: Product[]; total: number }> {
    const safeLimit = Math.min(MAX_PAGINATION_LIMIT, Math.max(1, options.limit));
    const safePage = Math.max(1, options.page);
    const skip = (safePage - 1) * safeLimit;

    const [items, total] = await Promise.all([
      this.productModel
        .find(filter)
        .populate('category', 'name slug')
        .populate('inventories')
        .sort(options.sort ?? { createdAt: -1 })
        .skip(skip)
        .limit(safeLimit)
        .lean()
        .exec() as Promise<Product[]>,
      this.productModel.countDocuments(filter).exec(),
    ]);

    return { items, total };
  }

  async findOneWithRelations(filter: Record<string, unknown>): Promise<Product | null> {
    return (await this.productModel
      .findOne(filter)
      .populate('category', 'name slug')
      .populate('inventories')
      .lean()
      .exec()) as Product | null;
  }

  async findManyWithRelations(
    filter: Record<string, unknown>,
    options?: { sort?: Record<string, SortOrderValue>; limit?: number },
  ): Promise<Product[]> {
    const query = this.productModel
      .find(filter)
      .populate('category', 'name slug')
      .populate('inventories');

    if (options?.sort) {
      query.sort(options.sort);
    }
    if (options?.limit && options.limit > 0) {
      query.limit(Math.min(MAX_PAGINATION_LIMIT, options.limit));
    }

    return (await query.lean().exec()) as Product[];
  }

  async searchByRegexAggregation(
    escapedQuery: string,
    limit: number,
  ): Promise<ProductSearchAggregateRow[]> {
    const safeLimit = Math.min(MAX_PAGINATION_LIMIT, Math.max(1, limit));
    const searchRegex = new RegExp(escapedQuery, 'i');
    const exactRegex = new RegExp(`^${escapedQuery}$`, 'i');
    const prefixRegex = new RegExp(`^${escapedQuery}`, 'i');

    const pipeline: PipelineStage[] = [
      {
        $match: {
          isActive: true,
          $or: [{ name: searchRegex }, { brand: searchRegex }, { slug: searchRegex }],
        },
      },
      {
        $addFields: {
          score: {
            $cond: {
              if: { $regexMatch: { input: '$name', regex: exactRegex } },
              then: 10,
              else: {
                $cond: {
                  if: { $regexMatch: { input: '$name', regex: prefixRegex } },
                  then: 5,
                  else: {
                    $cond: {
                      if: { $regexMatch: { input: '$brand', regex: exactRegex } },
                      then: 3,
                      else: 1,
                    },
                  },
                },
              },
            },
          },
        },
      },
      { $sort: { score: -1, createdAt: -1 } },
      { $limit: safeLimit },
      {
        $project: {
          _id: 1,
          name: 1,
          slug: 1,
          thumbnail: {
            $let: {
              vars: {
                thumbImg: {
                  $filter: {
                    input: '$images',
                    as: 'img',
                    cond: { $eq: ['$$img.isThumbnail', true] },
                  },
                },
              },
              in: {
                $cond: {
                  if: { $gt: [{ $size: '$$thumbImg' }, 0] },
                  then: { $arrayElemAt: ['$$thumbImg.url', 0] },
                  else: { $arrayElemAt: ['$images.url', 0] },
                },
              },
            },
          },
          price: {
            $min: {
              $map: {
                input: '$variants',
                as: 'v',
                in: { $ifNull: ['$$v.salePrice', '$$v.price'] },
              },
            },
          },
          oldPrice: {
            $max: {
              $map: {
                input: '$variants',
                as: 'v',
                in: {
                  $cond: {
                    if: { $and: [{ $not: ['$$v.salePrice'] }, { $gt: ['$$v.price', 0] }] },
                    then: null,
                    else: '$$v.price',
                  },
                },
              },
            },
          },
          category: 1,
          variants: 1,
          brand: 1,
        },
      },
    ];

    const rawRows = (await this.productModel.aggregate(pipeline).exec()) as ProductSearchAggregateRow[];
    return (await this.productModel.populate(rawRows, {
      path: 'category',
      select: 'name slug',
    })) as ProductSearchAggregateRow[];
  }

  async insertInitialInventories(
    items: InitialInventoryInput[],
    session: ClientSession,
  ): Promise<void> {
    if (items.length === 0) {
      return;
    }
    await this.inventoryModel.insertMany(items, { session });
  }

  async upsertInventoryStock(
    productId: Types.ObjectId,
    sku: string,
    branchId: Types.ObjectId,
    stock: number,
    session?: ClientSession,
  ): Promise<void> {
    await this.inventoryModel
      .findOneAndUpdate(
        { product: productId, sku, branch: branchId },
        { $set: { stock } },
        { upsert: true, new: true, ...(session ? { session } : {}) },
      )
      .exec();
  }

  async deleteInventoriesByProduct(
    productId: Types.ObjectId,
    activeSkus?: string[],
    session?: ClientSession,
  ): Promise<void> {
    const filter: Record<string, unknown> = { product: productId };
    if (activeSkus) {
      filter.sku = { $nin: activeSkus };
    }
    await this.inventoryModel.deleteMany(filter, session ? { session } : undefined).exec();
  }

  async getDistinctBrands(filter: Record<string, unknown> = {}): Promise<string[]> {
    const brands = await this.productModel.distinct('brand', filter).exec();
    return brands
      .filter((b): b is string => typeof b === 'string' && b.trim().length > 0)
      .sort((a, b) => a.localeCompare(b));
  }
}
