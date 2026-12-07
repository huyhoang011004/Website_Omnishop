import {
  Body,
  Controller,
  Get,
  Post,
  Put,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { Roles } from '../../common/guards/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { createImageUploadOptions } from '../../common/utils/upload.config';
import { AccountRole } from '../auth-user/account/schemas/account.schema';
import { UpdateStoreSettingDto } from './dto/store-setting.dto';
import { SettingsService } from './settings.service';

@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get('public')
  async getPublicSettings() {
    const data = await this.settingsService.getPublicSettings();
    return { success: true, data };
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(AccountRole.ADMIN)
  async getAdminSettings() {
    const data = await this.settingsService.getAdminSettings();
    return { success: true, data };
  }

  @Put()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(AccountRole.ADMIN)
  async updateSettings(@Body() dto: UpdateStoreSettingDto) {
    const data = await this.settingsService.updateSettings(dto);
    return { success: true, message: 'Cập nhật cấu hình cửa hàng thành công', data };
  }

  @Post('upload')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(AccountRole.ADMIN)
  @UseInterceptors(FileInterceptor('image', createImageUploadOptions('settings', 'setting', 5)))
  uploadSettingImage(@UploadedFile() file: Express.Multer.File) {
    const url = this.settingsService.validateUploadedImage(file);
    return { success: true, url };
  }
}
