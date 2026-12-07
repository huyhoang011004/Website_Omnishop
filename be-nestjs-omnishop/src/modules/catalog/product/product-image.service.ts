import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import * as fs from 'fs';
import { RevalidateService } from '../../../common/services/revalidate.service';
import { MediaService } from '../../../common/utils/media.service';
import { ReorderProductImageItemDto, UpdateProductImageDto } from './dto/update-product.dto';
import { ProductRepository } from './repositories/product.repository';
import { Product, ProductImage } from './schemas/product.schema';

@Injectable()
export class ProductImageService {
  constructor(
    private readonly productRepository: ProductRepository,
    private readonly mediaService: MediaService,
    private readonly revalidateService: RevalidateService,
  ) {}

  async updateProductImage(
    productId: string,
    imageId: string,
    dto: UpdateProductImageDto,
    file?: Express.Multer.File,
  ): Promise<Product> {
    const product = await this.productRepository.findById(productId);
    if (!product) {
      if (file?.path && fs.existsSync(file.path)) {
        await fs.promises.unlink(file.path).catch(() => undefined);
      }
      throw new NotFoundException('Không tìm thấy sản phẩm');
    }

    const targetIdx = product.images.findIndex((img) => String(img._id) === imageId);
    if (targetIdx === -1) {
      if (file?.path && fs.existsSync(file.path)) {
        await fs.promises.unlink(file.path).catch(() => undefined);
      }
      throw new NotFoundException('Không tìm thấy ảnh sản phẩm');
    }

    if (file) {
      await this.mediaService.ensureValidMedia(file.path, ['image']);
    }

    const oldTarget = product.images[targetIdx];
    const nextImages = product.images.map((img, idx) => {
      if (idx === targetIdx) {
        return {
          ...img,
          ...(file ? { url: `/uploads/products/${file.filename}`, isUploaded: true } : {}),
          ...(dto.alt !== undefined ? { alt: dto.alt } : {}),
          ...(dto.isThumbnail !== undefined ? { isThumbnail: dto.isThumbnail } : {}),
        };
      }
      return dto.isThumbnail ? { ...img, isThumbnail: false } : img;
    });

    const updated = await this.productRepository.updateById(productId, {
      $set: { images: nextImages },
    });
    if (!updated) {
      if (file?.path && fs.existsSync(file.path)) {
        await fs.promises.unlink(file.path).catch(() => undefined);
      }
      throw new NotFoundException('Không tìm thấy sản phẩm');
    }

    if (file && oldTarget.isUploaded && oldTarget.url) {
      await this.mediaService.deleteFileIfExists(oldTarget.url);
    }

    void this.revalidateService.revalidate({
      tags: ['products'],
      paths: ['/', `/products/${updated.slug}`],
    });
    return updated;
  }

  async deleteProductImage(productId: string, imageId: string): Promise<Product> {
    const product = await this.productRepository.findById(productId);
    if (!product) {
      throw new NotFoundException('Không tìm thấy sản phẩm');
    }
    const target = product.images.find((img) => String(img._id) === imageId);
    if (!target) {
      throw new NotFoundException('Không tìm thấy ảnh sản phẩm');
    }

    const remaining = product.images.filter((img) => String(img._id) !== imageId);
    const updated = await this.productRepository.updateById(productId, {
      $set: { images: remaining },
    });
    if (!updated) {
      throw new NotFoundException('Không tìm thấy sản phẩm');
    }

    if (target.url) {
      await this.mediaService.deleteFileIfExists(target.url);
    }

    void this.revalidateService.revalidate({
      tags: ['products'],
      paths: ['/', `/products/${updated.slug}`],
    });
    return updated;
  }

  async reorderProductImages(
    productId: string,
    orders: ReorderProductImageItemDto[],
  ): Promise<Product> {
    if (!orders || orders.length === 0) {
      throw new BadRequestException('Danh sách thứ tự ảnh không được để trống');
    }

    const product = await this.productRepository.findById(productId);
    if (!product) {
      throw new NotFoundException('Không tìm thấy sản phẩm');
    }

    const sortedOrders = [...orders].sort((a, b) => a.order - b.order);
    const byId = new Map(product.images.map((img) => [String(img._id), img]));
    const reordered: ProductImage[] = [];

    for (const item of sortedOrders) {
      const found = byId.get(item.imageId);
      if (!found) {
        throw new BadRequestException(`imageId không hợp lệ: ${item.imageId}`);
      }
      reordered.push(found);
      byId.delete(item.imageId);
    }
    for (const leftover of byId.values()) {
      reordered.push(leftover);
    }

    const updated = await this.productRepository.updateById(productId, {
      $set: { images: reordered },
    });
    if (!updated) {
      throw new NotFoundException('Không tìm thấy sản phẩm');
    }

    void this.revalidateService.revalidate({
      tags: ['products'],
      paths: ['/', `/products/${updated.slug}`],
    });
    return updated;
  }
}
