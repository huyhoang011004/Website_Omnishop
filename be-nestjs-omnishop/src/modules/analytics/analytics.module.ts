import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Order, OrderSchema } from '../sales/order/schemas/order.schema';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsRepository } from './repositories/analytics.repository';
import { StockAnalyticsRepository } from './repositories/stock-analytics.repository';
import { RevenueAnalyticsService } from './revenue-analytics.service';
import { StockAnalyticsService } from './stock-analytics.service';

@Module({
  imports: [MongooseModule.forFeature([{ name: Order.name, schema: OrderSchema }])],
  controllers: [AnalyticsController],
  providers: [
    AnalyticsRepository,
    StockAnalyticsRepository,
    RevenueAnalyticsService,
    StockAnalyticsService,
  ],
  exports: [RevenueAnalyticsService, StockAnalyticsService],
})
export class AnalyticsModule {}
