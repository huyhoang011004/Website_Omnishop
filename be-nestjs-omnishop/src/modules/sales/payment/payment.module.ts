import { Module } from '@nestjs/common';
import { OrderModule } from '../order/order.module';
import { MoMoGatewayService } from './momo-gateway.service';
import { PaymentController } from './payment.controller';
import { PaymentService } from './payment.service';
import { VnPayGatewayService } from './vnpay-gateway.service';

@Module({
  imports: [OrderModule],
  controllers: [PaymentController],
  providers: [MoMoGatewayService, VnPayGatewayService, PaymentService],
  exports: [PaymentService],
})
export class PaymentModule {}
