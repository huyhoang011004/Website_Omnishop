import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { FlashSaleModule } from '../../catalog/flash-sale/flash-sale.module';
import { ProductModule } from '../../catalog/product/product.module';
import { VoucherModule } from '../voucher/voucher.module';
import { CartAdminController } from './cart.admin.controller';
import { CartController } from './cart.controller';
import { CartService } from './cart.service';
import { CartRepository } from './repositories/cart.repository';
import { Cart, CartSchema } from './schemas/cart.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Cart.name, schema: CartSchema }]),
    ProductModule,
    FlashSaleModule,
    VoucherModule,
  ],
  controllers: [CartAdminController, CartController],
  providers: [CartRepository, CartService],
  exports: [CartRepository, CartService],
})
export class CartModule {}
