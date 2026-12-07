import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Types } from 'mongoose';
import { MAX_PAGINATION_LIMIT, SortOrderValue } from '../../../common/repositories/base.repository';
import { escapeRegex } from '../../../common/utils/regex.util';
import { CategoryRepository } from '../category/repositories/category.repository';
import {
  ProductCategoryQueryDto,
  ProductListQueryDto,
  ProductSearchQueryDto,
  RelatedProductsQueryDto,
} from './dto/product-query.dto';
import {
  FormattedProduct,
  formatProductListResponse,
  formatProductResponse,
  formatProductWithInventories,
} from './helpers/product-formatter.helper';
import { ProductRepository } from './repositories/product.repository';
import { Product } from './schemas/product.schema';

@Injectable()
export class ProductPublicService {
  constructor(
    private readonly productRepository: ProductRepository,
    private readonly categoryRepository: CategoryRepository,
    private readonly configService: ConfigService,
  ) {}

  private getBaseUrl(): string {
    return this.configService.get<string>('BASE_URL')?.trim() || 'http://localhost:5000';
  }

  async getAllProducts(query: ProductListQueryDto) {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(MAX_PAGINATION_LIMIT, Math.max(1, query.limit ?? 8));
    const filter: Record<string, unknown> = {};

    if (query.search?.trim()) {
      const safeRegex = new RegExp(escapeRegex(query.search.trim()), 'i');
      filter.$or = [{ name: safeRegex }, { brand: safeRegex }, { 'variants.sku': safeRegex }];
    }

    const { items, total } = await this.productRepository.findPaginatedWithRelations(filter, {
      page,
      limit,
      sort: { createdAt: -1 },
    });

    const products = formatProductListResponse(items, query.branchId, this.getBaseUrl());
    return {
      success: true,
      currentPage: page,
      totalPages: Math.ceil(total / limit) || 1,
      totalProducts: total,
      products,
    };
  }

  async getProductsByCategory(categoryIdOrSlug: string, query: ProductCategoryQueryDto) {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(MAX_PAGINATION_LIMIT, Math.max(1, query.limit ?? 8));

    const category = Types.ObjectId.isValid(categoryIdOrSlug)
      ? await this.categoryRepository.findById(categoryIdOrSlug)
      : await this.categoryRepository.findBySlug(categoryIdOrSlug);

    if (!category) {
      throw new NotFoundException('Không tìm thấy danh mục');
    }

    const descendants = await this.categoryRepository.findMany(
      { $or: [{ _id: category._id }, { ancestors: category._id }] },
      { select: '_id' },
    );
    const categoryIds = descendants.map((c) => c._id);

    const filter: Record<string, unknown> = { category: { $in: categoryIds } };
    if (query.brand && query.brand !== 'all') {
      filter.brand = { $regex: new RegExp(`^${escapeRegex(query.brand)}$`, 'i') };
    }

    let sort: Record<string, SortOrderValue> = { createdAt: -1 };
    if (query.sort === 'price_asc') {
      sort = { 'variants.salePrice': 1, 'variants.price': 1 };
    } else if (query.sort === 'price_desc') {
      sort = { 'variants.salePrice': -1, 'variants.price': -1 };
    }

    const { items, total } = await this.productRepository.findPaginatedWithRelations(filter, {
      page,
      limit,
      sort,
    });

    return {
      success: true,
      currentPage: page,
      totalPages: Math.ceil(total / limit) || 1,
      totalProducts: total,
      products: formatProductListResponse(items, undefined, this.getBaseUrl()),
    };
  }

  async getProductById(
    idOrSlug: string,
    userInfo: { isDMember?: boolean } | null = null,
  ): Promise<FormattedProduct> {
    const filter = Types.ObjectId.isValid(idOrSlug)
      ? { _id: new Types.ObjectId(idOrSlug) }
      : { slug: idOrSlug };

    const product = await this.productRepository.findOneWithRelations(filter);
    if (!product) {
      throw new NotFoundException('Không tìm thấy sản phẩm');
    }

    return formatProductResponse(product, userInfo);
  }

  async getProductBySku(sku: string): Promise<FormattedProduct> {
    const product = await this.productRepository.findOneWithRelations({ 'variants.sku': sku });
    if (!product) {
      throw new NotFoundException('Không tìm thấy sản phẩm');
    }
    return formatProductWithInventories(product);
  }

  async getTradeInProducts(): Promise<FormattedProduct[]> {
    const products = await this.productRepository.findManyWithRelations(
      { tradeInBonus: { $gt: 0 }, isActive: true },
      { sort: { tradeInBonus: -1 } },
    );
    return products.map((p) => formatProductResponse(p));
  }

  async searchProducts(query: ProductSearchQueryDto) {
    const q = query.q?.trim();
    if (!q) {
      return [];
    }
    const limit = Math.min(MAX_PAGINATION_LIMIT, Math.max(1, query.limit ?? 10));
    const rows = await this.productRepository.searchByRegexAggregation(escapeRegex(q), limit);
    const baseUrl = this.getBaseUrl();

    return rows.map((product) => {
      let thumbUrl = product.thumbnail || '/placeholder-product.png';
      if (product.thumbnail && !product.thumbnail.startsWith('http')) {
        thumbUrl = `${baseUrl}${product.thumbnail}`;
      }
      return {
        ...product,
        thumbnail: thumbUrl,
        type: 'product',
      };
    });
  }

  async getRelatedProducts(
    idOrSlug: string,
    query: RelatedProductsQueryDto,
  ): Promise<FormattedProduct[]> {
    const limit = Math.min(50, Math.max(1, query.limit ?? 10));
    const filter = Types.ObjectId.isValid(idOrSlug)
      ? { _id: new Types.ObjectId(idOrSlug) }
      : { slug: idOrSlug };

    const product = await this.productRepository.findOne(filter);
    if (!product) {
      return [];
    }

    const prices = (product.variants ?? [])
      .map((v) => v.salePrice ?? v.price ?? 0)
      .filter((p) => p > 0);
    const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
    const maxPrice = prices.length > 0 ? Math.max(...prices) : 0;

    let categoryIds: Types.ObjectId[] = [product.category];
    const currentCategory = await this.categoryRepository.findById(product.category);
    if (currentCategory) {
      const topAncestorId =
        currentCategory.ancestors && currentCategory.ancestors.length > 0
          ? currentCategory.ancestors[0]
          : currentCategory._id;
      const relatedCats = await this.categoryRepository.findMany(
        { $or: [{ _id: topAncestorId }, { ancestors: topAncestorId }] },
        { select: '_id' },
      );
      categoryIds = relatedCats.map((c) => c._id);
    }

    const excludeIds = (query.exclude ? query.exclude.split(',') : [])
      .filter((id) => Types.ObjectId.isValid(id))
      .map((id) => new Types.ObjectId(id));
    const baseExclude = [product._id, ...excludeIds];

    const isUsedFilter: Record<string, unknown> = {};
    if (query.isUsed === 'true') {
      isUsedFilter.isUsed = true;
    } else if (query.isUsed === 'false') {
      isUsedFilter.isUsed = { $ne: true };
    }

    const related: Product[] = [];
    const seen = new Set<string>(baseExclude.map(String));

    const appendUnique = (items: Product[]) => {
      for (const item of items) {
        const key = String(item._id);
        if (!seen.has(key)) {
          seen.add(key);
          related.push(item);
        }
      }
    };

    if (minPrice > 0 || maxPrice > 0) {
      const priceMinLimit = minPrice * 0.8;
      const priceMaxLimit = maxPrice * 1.2;
      appendUnique(
        await this.productRepository.findManyWithRelations({
          _id: { $nin: Array.from(seen).map((id) => new Types.ObjectId(id)) },
          category: { $in: categoryIds },
          ...isUsedFilter,
          $or: [
            { 'variants.price': { $gte: priceMinLimit, $lte: priceMaxLimit } },
            { 'variants.salePrice': { $gte: priceMinLimit, $lte: priceMaxLimit } },
          ],
        }, { limit }),
      );
    }

    if (related.length < limit) {
      appendUnique(
        await this.productRepository.findManyWithRelations({
          _id: { $nin: Array.from(seen).map((id) => new Types.ObjectId(id)) },
          category: { $in: categoryIds },
          ...isUsedFilter,
        }, { limit: limit - related.length }),
      );
    }

    if (related.length < limit) {
      appendUnique(
        await this.productRepository.findManyWithRelations({
          _id: { $nin: Array.from(seen).map((id) => new Types.ObjectId(id)) },
          ...isUsedFilter,
        }, { limit: limit - related.length }),
      );
    }

    return related.slice(0, limit).map((p) => formatProductResponse(p));
  }

  async getBrands(categoryId?: string): Promise<string[]> {
    const filter: Record<string, unknown> = { isActive: true };
    if (categoryId && Types.ObjectId.isValid(categoryId)) {
      filter.category = new Types.ObjectId(categoryId);
    }
    return this.productRepository.getDistinctBrands(filter);
  }
}
