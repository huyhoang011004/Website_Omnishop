import { Module } from '@nestjs/common';
import { CartModule } from './cart/cart.module';
import { OrderModule } from './order/order.module';
import { PaymentModule } from './payment/payment.module';
import { VoucherModule } from './voucher/voucher.module';

@Module({
  imports: [VoucherModule, CartModule, OrderModule, PaymentModule],
  exports: [VoucherModule, CartModule, OrderModule, PaymentModule],
})
export class SalesModule {}
