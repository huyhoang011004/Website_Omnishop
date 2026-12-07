import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { Roles } from '../../../common/guards/roles.decorator';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { ParseObjectIdPipe } from '../../../common/pipes/parse-object-id.pipe';
import { createImageUploadOptions } from '../../../common/utils/upload.config';
import { AccountRole } from '../../auth-user/account/schemas/account.schema';
import { BannerService } from './banner.service';
import { CreateBannerDto, QueryBannerDto, UpdateBannerDto } from './dto/banner.dto';

@Controller('banners')
export class BannerController {
  constructor(private readonly bannerService: BannerService) {}

  @Get()
  async getAllBanners(@Query() query: QueryBannerDto) {
    const data = await this.bannerService.getAllBanners(query);
    return { success: true, data };
  }

  @Post('upload')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(AccountRole.ADMIN)
  @UseInterceptors(FileInterceptor('image', createImageUploadOptions('banners', 'banner', 5)))
  async uploadBannerImage(@UploadedFile() file: Express.Multer.File) {
    const url = await this.bannerService.validateUploadedBanner(file);
    return { success: true, url };
  }

  @Get(':id')
  async getBannerById(@Param('id', ParseObjectIdPipe) id: string) {
    const data = await this.bannerService.getBannerById(id);
    return { success: true, data };
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(AccountRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  async createBanner(@Body() dto: CreateBannerDto) {
    const data = await this.bannerService.createBanner(dto);
    return { success: true, message: 'Tạo banner thành công', data };
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(AccountRole.ADMIN)
  async updateBanner(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateBannerDto,
  ) {
    const data = await this.bannerService.updateBanner(id, dto);
    return { success: true, message: 'Cập nhật banner thành công', data };
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(AccountRole.ADMIN)
  async deleteBanner(@Param('id', ParseObjectIdPipe) id: string) {
    await this.bannerService.deleteBanner(id);
    return { success: true, message: 'Xóa banner thành công' };
  }
}
