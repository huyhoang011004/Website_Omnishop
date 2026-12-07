import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { BaseRepository } from '../../../../common/repositories/base.repository';
import { Branch } from '../schemas/branch.schema';

export interface BranchInventoryItem {
  _id: Types.ObjectId;
  name: string;
  variant: Record<string, unknown>;
  stock: number;
}

@Injectable()
export class BranchRepository extends BaseRepository<Branch> {
  constructor(@InjectModel(Branch.name) branchModel: Model<Branch>) {
    super(branchModel);
  }

  async findAllBranches(includeInactive: boolean): Promise<Branch[]> {
    const filter = includeInactive ? {} : { isActive: true };
    return this.findMany(filter);
  }

  /**
   * Truy vấn trực tiếp collection `inventories` (do InventoryModule tách riêng ở T8)
   * để tránh phụ thuộc chéo schema trong giai đoạn migrate từng phần.
   */
  async findBranchInventory(branchId: string): Promise<BranchInventoryItem[]> {
    const inventoriesCollection = this.model.db.collection('inventories');
    const results = await inventoriesCollection
      .aggregate<BranchInventoryItem>([
        {
          $match: {
            branch: new Types.ObjectId(branchId),
            stock: { $gt: 0 },
          },
        },
        {
          $lookup: {
            from: 'products',
            localField: 'product',
            foreignField: '_id',
            as: 'productDoc',
          },
        },
        { $unwind: '$productDoc' },
        {
          $project: {
            name: '$productDoc.name',
            _id: '$productDoc._id',
            variant: {
              $filter: {
                input: '$productDoc.variants',
                as: 'v',
                cond: { $eq: ['$$v.sku', '$sku'] },
              },
            },
            stock: '$stock',
          },
        },
        { $unwind: '$variant' },
      ])
      .toArray();

    return results;
  }

  async hasActiveInventory(branchId: string): Promise<boolean> {
    const inventoriesCollection = this.model.db.collection('inventories');
    const existing = await inventoriesCollection.findOne(
      {
        branch: new Types.ObjectId(branchId),
        stock: { $gt: 0 },
      },
      { projection: { _id: 1 } },
    );
    return existing !== null;
  }
}
