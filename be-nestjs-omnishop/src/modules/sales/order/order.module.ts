import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { FlashSaleModule } from '../../catalog/flash-sale/flash-sale.module';
import { ProductModule } from '../../catalog/product/product.module';
import { BranchModule } from '../../fulfillment/branch/branch.module';
import { GhnModule } from '../../fulfillment/ghn/ghn.module';
import { InventoryModule } from '../../fulfillment/inventory/inventory.module';
import { CartModule } from '../cart/cart.module';
import { VoucherModule } from '../voucher/voucher.module';
import { OrderLifecycleService } from './order-lifecycle.service';
import { OrderPricingService } from './order-pricing.service';
import { OrderQueryService } from './order-query.service';
import { OrderReturnService } from './order-return.service';
import { OrderController } from './order.controller';
import { OrderRepository } from './repositories/order.repository';
import { Order, OrderSchema } from './schemas/order.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Order.name, schema: OrderSchema }]),
    ProductModule,
    FlashSaleModule,
    VoucherModule,
    CartModule,
    BranchModule,
    InventoryModule,
    GhnModule,
  ],
  controllers: [OrderController],
  providers: [
    OrderRepository,
    OrderPricingService,
    OrderLifecycleService,
    OrderQueryService,
    OrderReturnService,
  ],
  exports: [
    OrderRepository,
    OrderPricingService,
    OrderLifecycleService,
    OrderQueryService,
    OrderReturnService,
  ],
})
export class OrderModule {}
