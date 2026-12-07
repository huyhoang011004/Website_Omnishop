import { Global, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { StoreSettingRepository } from './repositories/store-setting.repository';
import {
  STORE_SETTINGS_READER,
  StoreSetting,
  StoreSettingSchema,
} from './schemas/store-setting.schema';
import { SettingsController } from './settings.controller';
import { SettingsService } from './settings.service';

@Global()
@Module({
  imports: [MongooseModule.forFeature([{ name: StoreSetting.name, schema: StoreSettingSchema }])],
  controllers: [SettingsController],
  providers: [
    SettingsService,
    StoreSettingRepository,
    { provide: STORE_SETTINGS_READER, useExisting: SettingsService },
  ],
  exports: [SettingsService, StoreSettingRepository, STORE_SETTINGS_READER],
})
export class SettingsModule {}
