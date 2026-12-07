import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { Roles } from '../../../common/guards/roles.decorator';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { ParseObjectIdPipe } from '../../../common/pipes/parse-object-id.pipe';
import { AccountRole } from '../../auth-user/account/schemas/account.schema';
import { CreateFlashSaleDto, QueryFlashSaleDto, UpdateFlashSaleDto } from './dto/flash-sale.dto';
import { FlashSaleService } from './flash-sale.service';

@Controller('flash-sales/admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AccountRole.ADMIN)
export class FlashSaleAdminController {
  constructor(private readonly flashSaleService: FlashSaleService) {}

  @Get('all')
  async getAllFlashSales(@Query() query: QueryFlashSaleDto) {
    return this.flashSaleService.getAllFlashSales(query);
  }

  @Post()
  async createFlashSale(@Body() dto: CreateFlashSaleDto) {
    return this.flashSaleService.createFlashSale(dto);
  }

  @Get(':id')
  async getFlashSaleById(@Param('id', ParseObjectIdPipe) id: string) {
    return this.flashSaleService.getFlashSaleById(id);
  }

  @Put(':id')
  async updateFlashSale(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateFlashSaleDto,
  ) {
    return this.flashSaleService.updateFlashSale(id, dto);
  }

  @Delete(':id')
  async deleteFlashSale(@Param('id', ParseObjectIdPipe) id: string) {
    return this.flashSaleService.deleteFlashSale(id);
  }

  @Patch(':id/status')
  async toggleFlashSaleStatus(@Param('id', ParseObjectIdPipe) id: string) {
    return this.flashSaleService.toggleFlashSaleStatus(id);
  }
}
