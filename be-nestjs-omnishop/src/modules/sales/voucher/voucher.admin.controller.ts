import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { Roles } from '../../../common/guards/roles.decorator';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { ParseObjectIdPipe } from '../../../common/pipes/parse-object-id.pipe';
import { AccountRole } from '../../auth-user/account/schemas/account.schema';
import { CreateVoucherDto, UpdateVoucherDto } from './dto/voucher.dto';
import { VoucherService } from './voucher.service';

@Controller('vouchers')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AccountRole.ADMIN)
export class VoucherAdminController {
  constructor(private readonly voucherService: VoucherService) {}

  @Get('admin')
  async getAllVouchersAdmin() {
    return this.voucherService.getAllVouchersAdmin();
  }

  @Post()
  async createVoucher(@Body() dto: CreateVoucherDto) {
    return this.voucherService.createVoucher(dto);
  }

  @Put(':id')
  async updateVoucher(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateVoucherDto,
  ) {
    return this.voucherService.updateVoucher(id, dto);
  }

  @Delete(':id')
  async deleteVoucher(@Param('id', ParseObjectIdPipe) id: string) {
    return this.voucherService.deleteVoucher(id);
  }
}
