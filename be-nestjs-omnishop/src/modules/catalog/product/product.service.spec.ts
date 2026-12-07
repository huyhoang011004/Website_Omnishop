import { jest } from '@jest/globals';
import { NotFoundException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { Types } from 'mongoose';
import type { CategoryRepository } from '../category/repositories/category.repository';
import type { ProductPublicService as ProductPublicServiceType } from './product-public.service';
import type { ProductRepository } from './repositories/product.repository';
import { ProductCondition, type Product } from './schemas/product.schema';

jest.unstable_mockModule('@nestjs/config', () => ({
  ConfigService: class ConfigService {},
}));

let ProductPublicServiceCtor: typeof ProductPublicServiceType;

beforeAll(async () => {
  ({ ProductPublicService: ProductPublicServiceCtor } = await import('./product-public.service'));
});

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    _id: new Types.ObjectId(),
    name: 'iPhone 16 Pro Max',
    slug: 'iphone-16-pro-max',
    images: [{ url: '/uploads/products/p1.jpg', isUploaded: true, isThumbnail: true, alt: 'p1' }],
    video: null,
    category: new Types.ObjectId(),
    brand: 'Apple',
    condition: ProductCondition.NEW,
    warrantyPeriod: '12 tháng',
    ratingsAverage: 0,
    ratingsCount: 0,
    discountDMember: 1,
    tradeInBonus: 0,
    variants: [
      {
        color: 'Titan',
        ram: '8GB',
        rom: '256GB',
        price: 34990000,
        salePrice: 32990000,
        importPrice: 28000000,
        sku: 'IP16PM-256',
      },
    ],
    isActive: true,
    inventories: [],
    ...overrides,
  };
}

describe('ProductPublicService', () => {
  let service: ProductPublicServiceType;
  let productRepository: {
    findPaginatedWithRelations: jest.Mock<
      (
        filter: Record<string, unknown>,
        options: { page: number; limit: number },
      ) => Promise<{ items: Product[]; total: number }>
    >;
    findOneWithRelations: jest.Mock<(filter: Record<string, unknown>) => Promise<Product | null>>;
    findManyWithRelations: jest.Mock<
      (filter: Record<string, unknown>, options?: unknown) => Promise<Product[]>
    >;
    searchByRegexAggregation: jest.Mock<(q: string, limit: number) => Promise<unknown[]>>;
    findOne: jest.Mock<(filter: Record<string, unknown>) => Promise<Product | null>>;
  };
  let categoryRepository: {
    findById: jest.Mock<(id: string) => Promise<unknown>>;
    findBySlug: jest.Mock<(slug: string) => Promise<unknown>>;
    findMany: jest.Mock<(...args: unknown[]) => Promise<Array<{ _id: Types.ObjectId }>>>;
  };

  beforeEach(() => {
    productRepository = {
      findPaginatedWithRelations: jest.fn(),
      findOneWithRelations: jest.fn(),
      findManyWithRelations: jest.fn(),
      searchByRegexAggregation: jest.fn(),
      findOne: jest.fn(),
    };
    categoryRepository = {
      findById: jest.fn(),
      findBySlug: jest.fn(),
      findMany: jest.fn(),
    };
    const configService = {
      get: jest.fn(() => 'http://localhost:5000'),
    } as unknown as ConfigService;

    service = new ProductPublicServiceCtor(
      productRepository as unknown as ProductRepository,
      categoryRepository as unknown as CategoryRepository,
      configService,
    );
  });

  it('escape ký tự regex đặc biệt và cap limit <= 100 khi getAllProducts', async () => {
    productRepository.findPaginatedWithRelations.mockResolvedValue({
      items: [makeProduct()],
      total: 1,
    });

    const result = await service.getAllProducts({
      page: 1,
      limit: 999,
      search: 'iPhone (16)+',
    });

    expect(result.totalProducts).toBe(1);
    const [filter, options] = productRepository.findPaginatedWithRelations.mock.calls[0];
    expect(options.limit).toBe(100);
    const orClauses = filter.$or as Array<{ name: RegExp }>;
    expect(orClauses[0].name.source).toContain('\\(16\\)\\+');
  });

  it('trả về mảng rỗng khi searchProducts có q rỗng', async () => {
    const result = await service.searchProducts({ q: '   ' });
    expect(result).toEqual([]);
    expect(productRepository.searchByRegexAggregation).not.toHaveBeenCalled();
  });

  it('tính finalPrice cho D.Member khi getProductById', async () => {
    productRepository.findOneWithRelations.mockResolvedValue(
      makeProduct({ discountDMember: 2, tradeInBonus: 500000 }),
    );

    const product = await service.getProductById(String(new Types.ObjectId()), { isDMember: true });
    // 32990000 - 2% = 32330200 - 500000 = 31830200
    expect(product.finalPrice).toBe(31830200);
  });

  it('ném NotFoundException khi getProductById không tìm thấy', async () => {
    productRepository.findOneWithRelations.mockResolvedValue(null);
    await expect(service.getProductById('khong-ton-tai')).rejects.toThrow(NotFoundException);
  });

  it('getProductsByCategory tìm danh mục con, escape regex brand và sắp xếp theo giá', async () => {
    const catId = new Types.ObjectId();
    const childCatId = new Types.ObjectId();
    categoryRepository.findBySlug.mockResolvedValue({ _id: catId });
    categoryRepository.findMany.mockResolvedValue([{ _id: catId }, { _id: childCatId }]);
    productRepository.findPaginatedWithRelations.mockResolvedValue({
      items: [makeProduct()],
      total: 1,
    });

    const res = await service.getProductsByCategory('dien-thoai', {
      brand: 'Apple+',
      sort: 'price_asc',
      page: 1,
      limit: 20,
    });

    expect(res.totalProducts).toBe(1);
    const [filter, options] = productRepository.findPaginatedWithRelations.mock.calls[0] as unknown as [
      { category: { $in: Types.ObjectId[] }; brand: { $regex: RegExp } },
      { sort: Record<string, number> },
    ];
    expect(filter.category.$in).toEqual([catId, childCatId]);
    expect(filter.brand.$regex.source).toBe('^Apple\\+$');
    expect(options.sort).toEqual({ 'variants.salePrice': 1, 'variants.price': 1 });
  });

  it('getProductBySku trả về sản phẩm kèm inventory hoặc ném NotFoundException', async () => {
    productRepository.findOneWithRelations.mockResolvedValueOnce(null);
    await expect(service.getProductBySku('MISSING')).rejects.toThrow(NotFoundException);

    productRepository.findOneWithRelations.mockResolvedValueOnce(makeProduct());
    const found = await service.getProductBySku('IP16PM-256');
    expect(found.variants[0].sku).toBe('IP16PM-256');
  });

  it('getTradeInProducts lọc sản phẩm thu cũ đổi mới còn hoạt động', async () => {
    productRepository.findManyWithRelations.mockResolvedValue([makeProduct({ tradeInBonus: 1000000 })]);

    const res = await service.getTradeInProducts();
    expect(res).toHaveLength(1);
    expect(productRepository.findManyWithRelations).toHaveBeenCalledWith(
      { tradeInBonus: { $gt: 0 }, isActive: true },
      { sort: { tradeInBonus: -1 } },
    );
  });

  it('getRelatedProducts trả về mảng rỗng khi không thấy sản phẩm và lọc exclude IDs', async () => {
    productRepository.findOne.mockResolvedValueOnce(null);
    expect(await service.getRelatedProducts('missing', {})).toEqual([]);

    const mainProd = makeProduct();
    const relatedProd = makeProduct({ _id: new Types.ObjectId(), slug: 'other' });
    productRepository.findOne.mockResolvedValueOnce(mainProd);
    categoryRepository.findById.mockResolvedValue({ _id: mainProd.category, ancestors: [] });
    categoryRepository.findMany.mockResolvedValue([{ _id: mainProd.category }]);
    productRepository.findManyWithRelations.mockResolvedValue([relatedProd]);

    const related = await service.getRelatedProducts(String(mainProd._id), { limit: 1 });
    expect(related).toHaveLength(1);
    expect(related[0].slug).toBe('other');
  });
});
