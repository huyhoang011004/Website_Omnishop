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
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { Roles } from '../../../common/guards/roles.decorator';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { ParseObjectIdPipe } from '../../../common/pipes/parse-object-id.pipe';
import { AccountRole } from '../../auth-user/account/schemas/account.schema';
import {
  CreateHomeSectionDto,
  ReorderHomeSectionsDto,
  UpdateHomeSectionDto,
} from './dto/home-section.dto';
import { HomeSectionService } from './home-section.service';

@Controller('home-sections')
export class HomeSectionController {
  constructor(private readonly homeSectionService: HomeSectionService) {}

  @Get()
  async getPublicSections() {
    const data = await this.homeSectionService.getPublicSections();
    return { success: true, data };
  }

  @Get('admin')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(AccountRole.ADMIN)
  async getAllSections() {
    const data = await this.homeSectionService.getAllSections();
    return { success: true, data };
  }

  @Get(':id')
  async getSectionById(@Param('id', ParseObjectIdPipe) id: string) {
    const data = await this.homeSectionService.getSectionById(id);
    return { success: true, data };
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(AccountRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  async createSection(@Body() dto: CreateHomeSectionDto) {
    const data = await this.homeSectionService.createSection(dto);
    return { success: true, message: 'Tạo block trang chủ thành công', data };
  }

  @Put('reorder')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(AccountRole.ADMIN)
  async reorderSections(@Body() dto: ReorderHomeSectionsDto) {
    const data = await this.homeSectionService.reorderSections(dto);
    return { success: true, message: 'Sắp xếp block trang chủ thành công', data };
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(AccountRole.ADMIN)
  async updateSection(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateHomeSectionDto,
  ) {
    const data = await this.homeSectionService.updateSection(id, dto);
    return { success: true, message: 'Cập nhật block trang chủ thành công', data };
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(AccountRole.ADMIN)
  async deleteSection(@Param('id', ParseObjectIdPipe) id: string) {
    await this.homeSectionService.deleteSection(id);
    return { success: true, message: 'Xóa block trang chủ thành công' };
  }
}
