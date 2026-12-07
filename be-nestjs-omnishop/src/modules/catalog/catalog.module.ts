import { Module } from '@nestjs/common';
import { CategoryModule } from './category/category.module';
import { FlashSaleModule } from './flash-sale/flash-sale.module';
import { ProductModule } from './product/product.module';

@Module({
  imports: [CategoryModule, ProductModule, FlashSaleModule],
  exports: [CategoryModule, ProductModule, FlashSaleModule],
})
export class CatalogModule {}
