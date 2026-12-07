import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../../../common/guards/current-user.decorator';
import { OptionalJwtGuard } from '../../../common/guards/optional-jwt.guard';
import {
  ProductCategoryQueryDto,
  ProductListQueryDto,
  ProductSearchQueryDto,
  RelatedProductsQueryDto,
} from './dto/product-query.dto';
import { ProductPublicService } from './product-public.service';

@Controller('products')
export class ProductController {
  constructor(private readonly productPublicService: ProductPublicService) {}

  @Get('search')
  async searchProducts(@Query() query: ProductSearchQueryDto) {
    return this.productPublicService.searchProducts(query);
  }

  @Get('brands')
  async getBrands(@Query('category') category?: string) {
    const data = await this.productPublicService.getBrands(category);
    return { success: true, data };
  }

  @Get('trade-in')
  async getTradeInProducts() {
    return this.productPublicService.getTradeInProducts();
  }

  @Get('sku/:sku')
  async getProductBySku(@Param('sku') sku: string) {
    return this.productPublicService.getProductBySku(sku);
  }

  @Get('category/:categoryID')
  async getProductsByCategory(
    @Param('categoryID') categoryID: string,
    @Query() query: ProductCategoryQueryDto,
  ) {
    return this.productPublicService.getProductsByCategory(categoryID, query);
  }

  @Get(':id/related')
  async getRelatedProducts(
    @Param('id') id: string,
    @Query() query: RelatedProductsQueryDto,
  ) {
    return this.productPublicService.getRelatedProducts(id, query);
  }

  @Get()
  async getAllProducts(@Query() query: ProductListQueryDto) {
    return this.productPublicService.getAllProducts(query);
  }

  @Get(':id')
  @UseGuards(OptionalJwtGuard)
  async getProductById(
    @Param('id') id: string,
    @CurrentUser() user: { isDMember?: boolean } | null,
  ) {
    return this.productPublicService.getProductById(id, user);
  }
}
