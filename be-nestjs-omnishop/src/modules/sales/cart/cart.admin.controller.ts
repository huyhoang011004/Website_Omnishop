import { Controller, Delete, Get, NotFoundException, Param, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { Roles } from '../../../common/guards/roles.decorator';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { ParseObjectIdPipe } from '../../../common/pipes/parse-object-id.pipe';
import { AccountRole } from '../../auth-user/account/schemas/account.schema';
import { CartRepository } from './repositories/cart.repository';

@Controller('cart/admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AccountRole.ADMIN)
export class CartAdminController {
  constructor(private readonly cartRepository: CartRepository) {}

  @Get('all')
  async getAllCarts() {
    return this.cartRepository.findAllAdminPopulated();
  }

  @Delete(':userId')
  async deleteCart(@Param('userId', ParseObjectIdPipe) userId: string) {
    const deleted = await this.cartRepository.deleteByUserId(userId);
    if (!deleted) {
      throw new NotFoundException('Giỏ hàng không tồn tại');
    }
    return { message: 'Đã xóa giỏ hàng của user' };
  }
}
