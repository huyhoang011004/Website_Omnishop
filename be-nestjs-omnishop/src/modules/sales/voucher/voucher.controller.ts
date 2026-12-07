import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../../../common/guards/current-user.decorator';
import { OptionalJwtGuard } from '../../../common/guards/optional-jwt.guard';
import { Account } from '../../auth-user/account/schemas/account.schema';
import { VoucherService } from './voucher.service';

@Controller('vouchers')
export class VoucherController {
  constructor(private readonly voucherService: VoucherService) {}

  @Get()
  @UseGuards(OptionalJwtGuard)
  async getAllVouchers(
    @CurrentUser() user: Account | null,
    @Query('isHSSVOnly') isHSSVOnly?: string,
  ) {
    return this.voucherService.getAllVouchers(user?._id ? String(user._id) : undefined, isHSSVOnly);
  }

  @Get(':code')
  async getVoucherByCode(@Param('code') code: string) {
    return this.voucherService.getVoucherByCode(code);
  }
}
