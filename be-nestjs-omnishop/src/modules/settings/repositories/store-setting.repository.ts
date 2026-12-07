import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseRepository } from '../../../common/repositories/base.repository';
import { DEFAULT_STORE_SETTINGS_KEY, StoreSetting } from '../schemas/store-setting.schema';

@Injectable()
export class StoreSettingRepository extends BaseRepository<StoreSetting> {
  constructor(
    @InjectModel(StoreSetting.name)
    private readonly storeSettingModel: Model<StoreSetting>,
  ) {
    super(storeSettingModel);
  }

  async findSingleton(): Promise<StoreSetting | null> {
    return this.storeSettingModel.findOne({ key: DEFAULT_STORE_SETTINGS_KEY }).lean<StoreSetting>().exec();
  }

  async upsertSingleton(payload: Partial<StoreSetting>): Promise<StoreSetting> {
    const updated = await this.storeSettingModel
      .findOneAndUpdate(
        { key: DEFAULT_STORE_SETTINGS_KEY },
        {
          $set: payload,
          $setOnInsert: { key: DEFAULT_STORE_SETTINGS_KEY },
        },
        {
          upsert: true,
          returnDocument: 'after',
          runValidators: true,
        },
      )
      .lean<StoreSetting>()
      .exec();

    return updated;
  }
}
