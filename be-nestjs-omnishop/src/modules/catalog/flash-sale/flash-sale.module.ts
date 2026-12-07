import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { FlashSaleAdminController } from './flash-sale.admin.controller';
import { FlashSaleController } from './flash-sale.controller';
import { FlashSaleService } from './flash-sale.service';
import { FlashSaleRepository } from './repositories/flash-sale.repository';
import { FlashSale, FlashSaleSchema } from './schemas/flash-sale.schema';

@Module({
  imports: [MongooseModule.forFeature([{ name: FlashSale.name, schema: FlashSaleSchema }])],
  controllers: [FlashSaleController, FlashSaleAdminController],
  providers: [FlashSaleRepository, FlashSaleService],
  exports: [FlashSaleRepository, FlashSaleService],
})
export class FlashSaleModule {}
