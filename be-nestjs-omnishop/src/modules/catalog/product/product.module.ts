import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Inventory, InventorySchema } from '../../fulfillment/inventory/schemas/inventory.schema';
import { CategoryModule } from '../category/category.module';
import { ProductAdminService } from './product-admin.service';
import { ProductImageService } from './product-image.service';
import { ProductPublicService } from './product-public.service';
import { ProductAdminController } from './product.admin.controller';
import { ProductController } from './product.controller';
import { ProductRepository } from './repositories/product.repository';
import { Product, ProductSchema } from './schemas/product.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Product.name, schema: ProductSchema },
      { name: Inventory.name, schema: InventorySchema },
    ]),
    CategoryModule,
  ],
  controllers: [ProductController, ProductAdminController],
  providers: [ProductRepository, ProductPublicService, ProductAdminService, ProductImageService],
  exports: [ProductRepository, ProductPublicService, ProductAdminService, ProductImageService],
})
export class ProductModule {}
