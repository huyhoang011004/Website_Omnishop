import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { BaseRepository } from '../../../../common/repositories/base.repository';
import { HomeSection } from '../schemas/home-section.schema';

@Injectable()
export class HomeSectionRepository extends BaseRepository<HomeSection> {
  constructor(
    @InjectModel(HomeSection.name)
    private readonly homeSectionModel: Model<HomeSection>,
  ) {
    super(homeSectionModel);
  }

  async findAllSorted(filter: Record<string, unknown> = {}): Promise<HomeSection[]> {
    return this.homeSectionModel
      .find(filter)
      .populate('category', 'name slug')
      .sort({ order: 1, createdAt: 1 })
      .lean<HomeSection[]>()
      .exec();
  }

  async bulkReorder(items: Array<{ id: string; order: number }>): Promise<void> {
    if (items.length === 0) return;
    await this.homeSectionModel.bulkWrite(
      items.map((item) => ({
        updateOne: {
          filter: { _id: new Types.ObjectId(item.id) },
          update: { $set: { order: item.order } },
        },
      })),
    );
  }
}
