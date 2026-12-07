import {
  Body,
  Controller,
  Delete,
  Param,
  ParseArrayPipe,
  Patch,
  Post,
  Put,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor, FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { Roles } from '../../../common/guards/roles.decorator';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { ParseObjectIdPipe } from '../../../common/pipes/parse-object-id.pipe';
import { createImageUploadOptions } from '../../../common/utils/upload.config';
import { AccountRole } from '../../auth-user/account/schemas/account.schema';
import { CreateProductDto } from './dto/create-product.dto';
import {
  ReorderProductImageItemDto,
  UpdateProductDto,
  UpdateProductImageDto,
} from './dto/update-product.dto';
import { ProductAdminService, ProductUploadedFiles } from './product-admin.service';
import { ProductImageService } from './product-image.service';

const PRODUCT_UPLOAD_OPTIONS = createImageUploadOptions('products', 'product', 5);

@Controller('products')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AccountRole.ADMIN)
export class ProductAdminController {
  constructor(
    private readonly productAdminService: ProductAdminService,
    private readonly productImageService: ProductImageService,
  ) {}

  @Post()
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'images', maxCount: 6 },
        { name: 'variantImages', maxCount: 20 },
      ],
      PRODUCT_UPLOAD_OPTIONS,
    ),
  )
  async createProduct(
    @Body() dto: CreateProductDto,
    @UploadedFiles() files: ProductUploadedFiles,
  ) {
    const data = await this.productAdminService.createProduct(dto, files);
    return {
      success: true,
      message: 'Tạo sản phẩm thành công',
      data,
    };
  }

  @Put(':id/images/reorder')
  async reorderImages(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body(new ParseArrayPipe({ items: ReorderProductImageItemDto, whitelist: true }))
    orders: ReorderProductImageItemDto[],
  ) {
    return this.productImageService.reorderProductImages(id, orders);
  }

  @Put(':id/images/:imageId/thumbnail')
  async setThumbnailImage(
    @Param('id', ParseObjectIdPipe) id: string,
    @Param('imageId', ParseObjectIdPipe) imageId: string,
  ) {
    return this.productImageService.updateProductImage(id, imageId, { isThumbnail: true });
  }

  @Put(':id/images/:imageId')
  @UseInterceptors(FileInterceptor('image', PRODUCT_UPLOAD_OPTIONS))
  async updateImage(
    @Param('id', ParseObjectIdPipe) id: string,
    @Param('imageId', ParseObjectIdPipe) imageId: string,
    @Body() dto: UpdateProductImageDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.productImageService.updateProductImage(id, imageId, dto, file);
  }

  @Delete(':id/images/:imageId')
  async deleteImage(
    @Param('id', ParseObjectIdPipe) id: string,
    @Param('imageId', ParseObjectIdPipe) imageId: string,
  ) {
    return this.productImageService.deleteProductImage(id, imageId);
  }

  @Put(':id')
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'images', maxCount: 6 },
        { name: 'variantImages', maxCount: 20 },
      ],
      PRODUCT_UPLOAD_OPTIONS,
    ),
  )
  async updateProduct(
    @Param('id') id: string,
    @Body() dto: UpdateProductDto,
    @UploadedFiles() files: ProductUploadedFiles,
  ) {
    const data = await this.productAdminService.updateProduct(id, dto, files);
    return {
      success: true,
      message: 'Cập nhật sản phẩm thành công',
      data,
    };
  }

  @Patch(':id')
  async toggleActive(@Param('id', ParseObjectIdPipe) id: string) {
    const product = await this.productAdminService.toggleActive(id);
    return {
      success: true,
      message: product.isActive
        ? 'Đã kích hoạt sản phẩm thành công'
        : 'Đã chuyển trạng thái sản phẩm sang ngừng kinh doanh (xóa mềm)',
      data: product,
    };
  }

  @Delete(':id')
  async deleteProduct(@Param('id') id: string) {
    await this.productAdminService.deleteProduct(id);
    return {
      success: true,
      message: 'Đã xóa sản phẩm và các tệp liên quan thành công',
    };
  }
}
