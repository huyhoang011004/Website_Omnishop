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
import { CurrentUser } from '../../../common/guards/current-user.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { ParseObjectIdPipe } from '../../../common/pipes/parse-object-id.pipe';
import { Account } from '../../auth-user/account/schemas/account.schema';
import { CartService } from './cart.service';
import { AddToCartDto, ApplyVoucherDto, ChangeVariantDto, UpdateCartItemDto } from './dto/cart.dto';

@Controller('cart')
@UseGuards(JwtAuthGuard)
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  async getCart(@CurrentUser() user: Account) {
    return this.cartService.getCart(String(user._id));
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  async addToCart(@CurrentUser() user: Account, @Body() dto: AddToCartDto) {
    return this.cartService.addToCart(String(user._id), dto);
  }

  @Put()
  async updateCartItem(@CurrentUser() user: Account, @Body() dto: UpdateCartItemDto) {
    return this.cartService.updateCartItem(String(user._id), dto);
  }

  @Put('change-variant')
  async changeCartItemVariant(@CurrentUser() user: Account, @Body() dto: ChangeVariantDto) {
    return this.cartService.changeCartItemVariant(String(user._id), dto);
  }

  @Post('apply-voucher')
  async applyVoucher(@CurrentUser() user: Account, @Body() dto: ApplyVoucherDto) {
    return this.cartService.applyVoucher(String(user._id), dto);
  }

  @Delete(':productId/:variantId')
  async removeFromCart(
    @CurrentUser() user: Account,
    @Param('productId', ParseObjectIdPipe) productId: string,
    @Param('variantId', ParseObjectIdPipe) variantId: string,
  ) {
    return this.cartService.removeFromCart(String(user._id), productId, variantId);
  }
}
