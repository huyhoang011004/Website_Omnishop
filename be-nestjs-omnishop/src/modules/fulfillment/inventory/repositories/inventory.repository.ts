import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ClientSession, Model, Types } from 'mongoose';
import { BaseRepository, MAX_PAGINATION_LIMIT } from '../../../../common/repositories/base.repository';
import { Product } from '../../../catalog/product/schemas/product.schema';
import { Inventory } from '../schemas/inventory.schema';

export const GLOBAL_CONFIG_SKU = 'GLOBAL_CONFIG_DUMMY';
export const DEFAULT_LOW_STOCK_THRESHOLD = 5;

export type StockStatusFilter = 'all' | 'low-stock' | 'out-of-stock';

export interface LowStockConfigResult {
  _id?: Types.ObjectId;
  sku?: string;
  lowStockThreshold: number;
}

export interface AggregateStockStatusParams {
  categoryFilter: Record<string, unknown>;
  targetBranchIds: Types.ObjectId[];
  threshold: number;
  stockFilter: StockStatusFilter;
  page: number;
  limit: number;
}

interface InventoryFacetResult {
  total: Array<{ count: number }>;
  paginatedData: Product[];
}

@Injectable()
export class InventoryRepository extends BaseRepository<Inventory> {
  constructor(
    @InjectModel(Inventory.name)
    private readonly inventoryModel: Model<Inventory>,
  ) {
    super(inventoryModel);
  }

  async getLowStockConfig(): Promise<LowStockConfigResult> {
    const globalConfig = await this.findOne({ sku: GLOBAL_CONFIG_SKU });
    if (globalConfig) {
      return globalConfig;
    }

    const legacyConfig = await this.findOne({});
    if (legacyConfig) {
      return legacyConfig;
    }

    return { lowStockThreshold: DEFAULT_LOW_STOCK_THRESHOLD };
  }

  async upsertLowStockThreshold(threshold: number): Promise<Inventory> {
    const existing = await this.findOne({ sku: GLOBAL_CONFIG_SKU });
    if (existing) {
      const updated = await this.updateOne(
        { sku: GLOBAL_CONFIG_SKU },
        { $set: { lowStockThreshold: threshold } },
      );
      if (updated) {
        return updated;
      }
    }

    return this.create({
      lowStockThreshold: threshold,
      product: new Types.ObjectId(),
      branch: new Types.ObjectId(),
      sku: GLOBAL_CONFIG_SKU,
    });
  }

  async findByProductSkuBranch(
    productId: Types.ObjectId,
    sku: string,
    branchId: Types.ObjectId,
    session?: ClientSession,
  ): Promise<Inventory | null> {
    return this.findOne(
      { product: productId, sku, branch: branchId },
      session ? { session } : undefined,
    );
  }

  async upsertStock(
    productId: Types.ObjectId,
    sku: string,
    branchId: Types.ObjectId,
    newStock: number,
    session?: ClientSession,
  ): Promise<Inventory | null> {
    return this.updateOne(
      { product: productId, sku, branch: branchId },
      { $set: { stock: newStock } },
      { upsert: true, new: true, ...(session ? { session } : {}) },
    );
  }

  async incrementStock(
    productId: Types.ObjectId,
    sku: string,
    branchId: Types.ObjectId,
    quantity: number,
    session?: ClientSession,
  ): Promise<Inventory | null> {
    return this.updateOne(
      { product: productId, sku, branch: branchId },
      { $inc: { stock: quantity } },
      { upsert: true, new: true, ...(session ? { session } : {}) },
    );
  }

  async decrementStockIfAvailable(
    productId: Types.ObjectId,
    sku: string,
    branchId: Types.ObjectId,
    quantity: number,
    session?: ClientSession,
  ): Promise<Inventory | null> {
    return (await this.inventoryModel
      .findOneAndUpdate(
        {
          product: productId,
          sku,
          branch: branchId,
          stock: { $gte: quantity },
        },
        { $inc: { stock: -quantity } },
        { new: true, ...(session ? { session } : {}) },
      )
      .lean()
      .exec()) as Inventory | null;
  }

  async aggregateProductsByStockStatus(
    params: AggregateStockStatusParams,
  ): Promise<{ items: Product[]; total: number }> {
    const safePage = Math.max(1, Math.floor(params.page));
    const safeLimit = Math.min(MAX_PAGINATION_LIMIT, Math.max(1, Math.floor(params.limit)));
    const skip = (safePage - 1) * safeLimit;

    const matchStockStage: Record<string, unknown>[] =
      params.stockFilter === 'all' ? [] : [{ $match: { overallStatus: params.stockFilter } }];

    const matchedInventoryExpr = {
      $arrayElemAt: [
        {
          $filter: {
            input: '$inventories',
            as: 'inv',
            cond: {
              $and: [
                { $eq: ['$$inv.sku', '$$v.sku'] },
                { $eq: ['$$inv.branch', '$$bId'] },
              ],
            },
          },
        },
        0,
      ],
    };

    const buildBranchVariantPredicate = (stockCondition: Record<string, unknown>) => ({
      $anyElementTrue: {
        $map: {
          input: { $ifNull: ['$variants', []] },
          as: 'v',
          in: {
            $anyElementTrue: {
              $map: {
                input: params.targetBranchIds,
                as: 'bId',
                in: {
                  $let: {
                    vars: { matched: matchedInventoryExpr },
                    in: stockCondition,
                  },
                },
              },
            },
          },
        },
      },
    });

    const pipeline: Record<string, unknown>[] = [
      { $match: params.categoryFilter },
      {
        $lookup: {
          from: 'inventories',
          localField: '_id',
          foreignField: 'product',
          as: 'inventories',
        },
      },
      {
        $lookup: {
          from: 'categories',
          localField: 'category',
          foreignField: '_id',
          pipeline: [{ $project: { _id: 1, name: 1, slug: 1 } }],
          as: 'categoryDoc',
        },
      },
      {
        $addFields: {
          category: { $ifNull: [{ $arrayElemAt: ['$categoryDoc', 0] }, '$category'] },
          hasOutOfStock: buildBranchVariantPredicate({
            $eq: [{ $ifNull: ['$$matched.stock', 0] }, 0],
          }),
          hasLowStock: buildBranchVariantPredicate({
            $let: {
              vars: { stockVal: { $ifNull: ['$$matched.stock', 0] } },
              in: {
                $and: [{ $gt: ['$$stockVal', 0] }, { $lte: ['$$stockVal', params.threshold] }],
              },
            },
          }),
        },
      },
      {
        $addFields: {
          overallStatus: {
            $cond: [
              '$hasOutOfStock',
              'out-of-stock',
              { $cond: ['$hasLowStock', 'low-stock', 'in-stock'] },
            ],
          },
        },
      },
      ...matchStockStage,
      { $sort: { updatedAt: -1 } },
      { $project: { categoryDoc: 0, hasOutOfStock: 0, hasLowStock: 0, overallStatus: 0 } },
      {
        $facet: {
          total: [{ $count: 'count' }],
          paginatedData: [{ $skip: skip }, { $limit: safeLimit }],
        },
      },
    ];

    const productsCollection = this.inventoryModel.db.collection('products');
    const [facetResult] = await productsCollection
      .aggregate<InventoryFacetResult>(pipeline)
      .toArray();

    return {
      items: facetResult?.paginatedData ?? [],
      total: facetResult?.total[0]?.count ?? 0,
    };
  }
}
