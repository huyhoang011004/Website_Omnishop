import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Types } from 'mongoose';
import { CategoryRepository } from '../../catalog/category/repositories/category.repository';
import {
  FormattedProduct,
  formatProductWithInventories,
  resolveProductImageUrl,
} from '../../catalog/product/helpers/product-formatter.helper';
import { ProductRepository } from '../../catalog/product/repositories/product.repository';
import { Product } from '../../catalog/product/schemas/product.schema';
import { BranchRepository } from '../branch/repositories/branch.repository';
import {
  GetLowStockQueryDto,
  GetOutOfStockQueryDto,
  GetProductsByBranchQueryDto,
} from './dto/inventory-query.dto';
import {
  InventoryRepository,
  LowStockConfigResult,
  StockStatusFilter,
} from './repositories/inventory.repository';
import { Inventory } from './schemas/inventory.schema';

export interface InventoryPaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
}

export interface LowStockProductsResult {
  products: FormattedProduct[];
  pagination: InventoryPaginationMeta;
  threshold: number;
  currentConfig: LowStockConfigResult;
}

export interface StockProductsResult {
  products: FormattedProduct[];
  pagination: InventoryPaginationMeta;
}

@Injectable()
export class InventoryQueryService {
  private readonly baseUrl: string;

  constructor(
    private readonly inventoryRepository: InventoryRepository,
    private readonly branchRepository: BranchRepository,
    private readonly categoryRepository: CategoryRepository,
    private readonly productRepository: ProductRepository,
    configService: ConfigService,
  ) {
    this.baseUrl = configService.get<string>('BASE_URL') ?? 'http://localhost:5000';
  }

  async getLowStockProducts(query: GetLowStockQueryDto): Promise<LowStockProductsResult> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const [branches, config, categoryFilter] = await Promise.all([
      this.branchRepository.findMany({}),
      this.inventoryRepository.getLowStockConfig(),
      this.buildCategoryFilter(query.category),
    ]);

    const threshold = query.threshold ?? config.lowStockThreshold;
    const targetBranchIds = branches.map((b) => new Types.ObjectId(String(b._id)));

    const { items, total } = await this.inventoryRepository.aggregateProductsByStockStatus({
      categoryFilter,
      targetBranchIds,
      threshold,
      stockFilter: 'low-stock',
      page,
      limit,
    });

    return {
      products: items.map((product) => this.formatInventoryProduct(product)),
      pagination: {
        page,
        limit,
        totalItems: total,
        totalPages: Math.ceil(total / limit),
      },
      threshold,
      currentConfig: config,
    };
  }

  async getOutOfStockProducts(query: GetOutOfStockQueryDto): Promise<StockProductsResult> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const [branches, config, categoryFilter] = await Promise.all([
      this.branchRepository.findMany({}),
      this.inventoryRepository.getLowStockConfig(),
      this.buildCategoryFilter(query.category),
    ]);

    const targetBranchIds = branches.map((b) => new Types.ObjectId(String(b._id)));

    const { items, total } = await this.inventoryRepository.aggregateProductsByStockStatus({
      categoryFilter,
      targetBranchIds,
      threshold: config.lowStockThreshold,
      stockFilter: 'out-of-stock',
      page,
      limit,
    });

    return {
      products: items.map((product) => this.formatInventoryProduct(product)),
      pagination: {
        page,
        limit,
        totalItems: total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getProductsByBranch(query: GetProductsByBranchQueryDto): Promise<StockProductsResult> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const stockFilter: StockStatusFilter = query.stockFilter ?? 'all';

    const [config, categoryFilter] = await Promise.all([
      this.inventoryRepository.getLowStockConfig(),
      this.buildCategoryFilter(query.category),
    ]);

    const targetBranchIds = [new Types.ObjectId(query.branchId)];

    const { items, total } = await this.inventoryRepository.aggregateProductsByStockStatus({
      categoryFilter,
      targetBranchIds,
      threshold: config.lowStockThreshold,
      stockFilter,
      page,
      limit,
    });

    return {
      products: items.map((product) => this.formatInventoryProduct(product)),
      pagination: {
        page,
        limit,
        totalItems: total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getLowStockThreshold(): Promise<LowStockConfigResult> {
    return this.inventoryRepository.getLowStockConfig();
  }

  async updateLowStockThreshold(threshold: number): Promise<Inventory> {
    return this.inventoryRepository.upsertLowStockThreshold(threshold);
  }

  async updateProductStock(
    productId: string,
    variantIndex: number,
    branchId: string,
    newStock: number,
  ): Promise<FormattedProduct | null> {
    const [product, branch] = await Promise.all([
      this.productRepository.findById(productId) as Promise<Product | null>,
      this.branchRepository.findById(branchId),
    ]);
    if (!product) {
      throw new NotFoundException('Không tìm thấy sản phẩm');
    }
    if (!branch) {
      throw new NotFoundException('Không tìm thấy chi nhánh');
    }

    const variant = product.variants[variantIndex];
    if (!variant) {
      throw new NotFoundException('Không tìm thấy phiên bản sản phẩm');
    }

    await this.inventoryRepository.upsertStock(
      new Types.ObjectId(productId),
      variant.sku,
      new Types.ObjectId(branchId),
      newStock,
    );

    const updatedProduct = await this.productRepository.findOneWithRelations({
      _id: new Types.ObjectId(productId),
    });
    return updatedProduct ? formatProductWithInventories(updatedProduct) : null;
  }

  private async buildCategoryFilter(categoryQuery?: string): Promise<Record<string, unknown>> {
    if (!categoryQuery) {
      return {};
    }

    const categoryDoc = Types.ObjectId.isValid(categoryQuery)
      ? await this.categoryRepository.findById(categoryQuery)
      : await this.categoryRepository.findBySlug(categoryQuery);

    if (!categoryDoc) {
      return { category: categoryQuery };
    }

    const categoryObjectId = new Types.ObjectId(String(categoryDoc._id));
    const descendantCategories = await this.categoryRepository.findMany({
      $or: [{ _id: categoryObjectId }, { ancestors: categoryObjectId }],
    });
    const categoryIds = descendantCategories.map((c) => new Types.ObjectId(String(c._id)));
    return { category: { $in: categoryIds } };
  }

  private formatInventoryProduct(product: Product): FormattedProduct {
    const formatted = formatProductWithInventories(product);
    const imageUrl =
      resolveProductImageUrl(formatted.images, this.baseUrl) ??
      this.normalizeFallbackImageUrl(formatted.imageUrl);

    return {
      ...formatted,
      imageUrl,
    };
  }

  private normalizeFallbackImageUrl(rawUrl?: string | null): string | null {
    if (!rawUrl) {
      return null;
    }
    return rawUrl.startsWith('http') ? rawUrl : `${this.baseUrl}${rawUrl}`;
  }
}
