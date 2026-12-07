import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CategoryModule } from '../../catalog/category/category.module';
import { ProductModule } from '../../catalog/product/product.module';
import { BranchModule } from '../branch/branch.module';
import { InventoryQueryService } from './inventory-query.service';
import { InventoryReceiptService } from './inventory-receipt.service';
import { InventoryController } from './inventory.controller';
import { InventoryRepository } from './repositories/inventory.repository';
import { StockReceiptRepository } from './repositories/stock-receipt.repository';
import { Inventory, InventorySchema } from './schemas/inventory.schema';
import { StockReceipt, StockReceiptSchema } from './schemas/stock-receipt.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Inventory.name, schema: InventorySchema },
      { name: StockReceipt.name, schema: StockReceiptSchema },
    ]),
    BranchModule,
    CategoryModule,
    ProductModule,
  ],
  controllers: [InventoryController],
  providers: [
    InventoryRepository,
    StockReceiptRepository,
    InventoryQueryService,
    InventoryReceiptService,
  ],
  exports: [
    InventoryRepository,
    StockReceiptRepository,
    InventoryQueryService,
    InventoryReceiptService,
  ],
})
export class InventoryModule {}
