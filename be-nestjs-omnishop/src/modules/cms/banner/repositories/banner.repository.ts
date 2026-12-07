import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseRepository } from '../../../../common/repositories/base.repository';
import { Banner } from '../schemas/banner.schema';

@Injectable()
export class BannerRepository extends BaseRepository<Banner> {
  constructor(@InjectModel(Banner.name) bannerModel: Model<Banner>) {
    super(bannerModel);
  }

  async findAllSorted(filter: Record<string, unknown> = {}): Promise<Banner[]> {
    return this.findMany(filter, { sort: { order: 1, createdAt: -1 } });
  }
}
