import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Types } from 'mongoose';
import { RevalidateService } from '../../../common/services/revalidate.service';
import { MediaService } from '../../../common/utils/media.service';
import { slugify } from '../../../common/utils/slugify.util';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { normalizeVariantInput } from './helpers/product-formatter.helper';
import {
  buildProductImages,
  buildVariantImageMap,
  cleanupUploadedFiles,
} from './helpers/product-image.helper';
import { InitialInventoryInput, ProductRepository } from './repositories/product.repository';
import { Product, ProductVariant } from './schemas/product.schema';

export interface ProductUploadedFiles {
  images?: Express.Multer.File[];
  variantImages?: Express.Multer.File[];
}

@Injectable()
export class ProductAdminService {
  private readonly logger = new Logger(ProductAdminService.name);

  constructor(
    private readonly productRepository: ProductRepository,
    private readonly mediaService: MediaService,
    private readonly revalidateService: RevalidateService,
    private readonly configService: ConfigService,
  ) {}

  private getBaseUrl(): string {
    return (this.configService.get<string>('BASE_URL') || 'http://localhost:5000').replace(
      /\/$/,
      '',
    );
  }

  private warnCleanup(filePath: string, error: unknown): void {
    this.logger.warn(`Không thể xóa file rollback ${filePath}: ${String(error)}`);
  }

  async createProduct(dto: CreateProductDto, files: ProductUploadedFiles = {}): Promise<Product> {
    const productFiles = files.images ?? [];
    const variantFiles = files.variantImages ?? [];
    const allUploaded = [...productFiles, ...variantFiles];

    for (const file of allUploaded) {
      try {
        await this.mediaService.ensureValidMedia(file.path, ['image']);
      } catch (err) {
        cleanupUploadedFiles(allUploaded, (fp, e) => this.warnCleanup(fp, e));
        throw err;
      }
    }

    const session = await this.productRepository.startSession();
    try {
      let createdProduct!: Product;
      const images =
        buildProductImages(dto.name, this.getBaseUrl(), dto.imagesState, productFiles) ?? [];
      const variantImageMap = buildVariantImageMap(variantFiles);

      const variants: ProductVariant[] = dto.variants.map((v, idx) =>
        normalizeVariantInput(v, variantImageMap[idx] ?? v.variantImage ?? null),
      );

      await session.withTransaction(async () => {
        createdProduct = await this.productRepository.create(
          {
            name: dto.name,
            slug: slugify(dto.name),
            category: new Types.ObjectId(dto.category),
            brand: dto.brand,
            description: dto.description,
            condition: dto.condition,
            warrantyPeriod: dto.warrantyPeriod,
            discountDMember: dto.discountDMember ?? 1,
            tradeInBonus: dto.tradeInBonus ?? 0,
            video: dto.video || null,
            isActive: dto.isActive ?? true,
            isUsed: dto.isUsed ?? false,
            images,
            variants,
            specs: dto.specs ?? [],
          },
          session,
        );

        const initialInventories: InitialInventoryInput[] = [];
        for (const variant of dto.variants) {
          for (const inv of variant.inventory ?? []) {
            initialInventories.push({
              product: createdProduct._id,
              sku: variant.sku,
              branch: new Types.ObjectId(inv.branch),
              stock: inv.stock ?? 0,
              lowStockThreshold: 5,
            });
          }
        }

        await this.productRepository.insertInitialInventories(initialInventories, session);
      });

      void this.revalidateService.revalidate({ tags: ['products'], paths: ['/'] });
      return createdProduct;
    } catch (error) {
      cleanupUploadedFiles(allUploaded, (fp, err) => this.warnCleanup(fp, err));
      throw error;
    } finally {
      await session.endSession();
    }
  }

  async updateProduct(
    idOrSlug: string,
    dto: UpdateProductDto,
    files: ProductUploadedFiles = {},
  ): Promise<Product> {
    const productFiles = files.images ?? [];
    const variantFiles = files.variantImages ?? [];
    const allUploaded = [...productFiles, ...variantFiles];

    const filter = Types.ObjectId.isValid(idOrSlug)
      ? { _id: new Types.ObjectId(idOrSlug) }
      : { slug: idOrSlug };

    const oldProduct = await this.productRepository.findOne(filter);
    if (!oldProduct) {
      cleanupUploadedFiles(allUploaded, (fp, err) => this.warnCleanup(fp, err));
      throw new NotFoundException('Không tìm thấy sản phẩm');
    }

    try {
      for (const file of allUploaded) {
        await this.mediaService.ensureValidMedia(file.path, ['image']);
      }

      const nextName = dto.name ?? oldProduct.name;
      const images = buildProductImages(nextName, this.getBaseUrl(), dto.imagesState, productFiles);
      const variantImageMap = buildVariantImageMap(variantFiles);

      const updatePayload: Partial<Product> = {
        ...(dto.name !== undefined ? { name: dto.name, slug: slugify(dto.name) } : {}),
        ...(dto.category !== undefined ? { category: new Types.ObjectId(dto.category) } : {}),
        ...(dto.brand !== undefined ? { brand: dto.brand } : {}),
        ...(dto.description !== undefined ? { description: dto.description } : {}),
        ...(dto.condition !== undefined ? { condition: dto.condition } : {}),
        ...(dto.warrantyPeriod !== undefined ? { warrantyPeriod: dto.warrantyPeriod } : {}),
        ...(dto.discountDMember !== undefined ? { discountDMember: dto.discountDMember } : {}),
        ...(dto.tradeInBonus !== undefined ? { tradeInBonus: dto.tradeInBonus } : {}),
        ...(dto.video !== undefined ? { video: dto.video || null } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        ...(dto.isUsed !== undefined ? { isUsed: dto.isUsed } : {}),
        ...(dto.specs !== undefined ? { specs: dto.specs } : {}),
        ...(images !== undefined ? { images } : {}),
      };

      const oldVariantImagesToDelete: string[] = [];
      if (dto.variants) {
        const oldVariantBySku = new Map(oldProduct.variants.map((v) => [v.sku, v]));
        updatePayload.variants = dto.variants.map((v, idx) => {
          const oldVariant = oldVariantBySku.get(v.sku);
          const newImg = variantImageMap[idx];
          if (newImg && oldVariant?.variantImage) {
            oldVariantImagesToDelete.push(oldVariant.variantImage);
          }
          return normalizeVariantInput(
            v,
            newImg ?? v.variantImage ?? oldVariant?.variantImage ?? null,
          );
        });
      }

      const session = await this.productRepository.startSession();
      let updated: Product | null = null;
      try {
        await session.withTransaction(async () => {
          updated = await this.productRepository.updateOne(
            filter,
            { $set: updatePayload },
            { session },
          );
          if (!updated) {
            throw new NotFoundException('Không tìm thấy sản phẩm');
          }

          if (dto.variants) {
            for (const variant of dto.variants) {
              for (const inv of variant.inventory ?? []) {
                await this.productRepository.upsertInventoryStock(
                  updated._id,
                  variant.sku,
                  new Types.ObjectId(inv.branch),
                  inv.stock ?? 0,
                  session,
                );
              }
            }
            const activeSkus = dto.variants.map((v) => v.sku);
            await this.productRepository.deleteInventoriesByProduct(
              updated._id,
              activeSkus,
              session,
            );
          }
        });
      } finally {
        await session.endSession();
      }

      if (!updated) {
        throw new NotFoundException('Không tìm thấy sản phẩm');
      }

      const finalUpdated: Product = updated;
      for (const oldVarImg of oldVariantImagesToDelete) {
        await this.mediaService.deleteFileIfExists(oldVarImg);
      }
      for (const imgUrl of dto.deletedImages ?? []) {
        await this.mediaService.deleteFileIfExists(imgUrl);
      }

      void this.revalidateService.revalidate({
        tags: ['products'],
        paths: ['/', `/products/${finalUpdated.slug}`],
      });
      return finalUpdated;
    } catch (error) {
      cleanupUploadedFiles(allUploaded, (fp, err) => this.warnCleanup(fp, err));
      throw error;
    }
  }

  async toggleActive(id: string): Promise<Product> {
    const current = await this.productRepository.findById(id, { select: 'isActive slug' });
    if (!current) {
      throw new NotFoundException('Không tìm thấy sản phẩm');
    }
    const updated = await this.productRepository.updateById(id, {
      $set: { isActive: !current.isActive },
    });
    if (!updated) {
      throw new NotFoundException('Không tìm thấy sản phẩm');
    }
    void this.revalidateService.revalidate({ tags: ['products'], paths: ['/'] });
    return updated;
  }

  async deleteProduct(idOrSlug: string): Promise<void> {
    const filter = Types.ObjectId.isValid(idOrSlug)
      ? { _id: new Types.ObjectId(idOrSlug) }
      : { slug: idOrSlug };

    const product = await this.productRepository.findOne(filter);
    if (!product) {
      throw new NotFoundException('Sản phẩm không tồn tại');
    }

    for (const img of product.images ?? []) {
      if (img.url) {
        await this.mediaService.deleteFileIfExists(img.url);
      }
    }
    for (const variant of product.variants ?? []) {
      if (variant.variantImage) {
        await this.mediaService.deleteFileIfExists(variant.variantImage);
      }
    }

    await this.productRepository.deleteOne(filter);
    await this.productRepository.deleteInventoriesByProduct(product._id);
    void this.revalidateService.revalidate({ tags: ['products'], paths: ['/'] });
  }
}
