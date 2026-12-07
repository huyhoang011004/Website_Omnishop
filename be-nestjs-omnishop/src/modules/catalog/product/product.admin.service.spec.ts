import { jest } from '@jest/globals';
import { NotFoundException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { Types } from 'mongoose';
import type { RevalidateService } from '../../../common/services/revalidate.service';
import type { MediaService } from '../../../common/utils/media.service';
import type { ProductAdminService as ProductAdminServiceType } from './product-admin.service';
import type { InitialInventoryInput, ProductRepository } from './repositories/product.repository';
import { ProductCondition, type Product } from './schemas/product.schema';

jest.unstable_mockModule('@nestjs/config', () => ({
  ConfigService: class ConfigService {},
}));

let ProductAdminServiceCtor: typeof ProductAdminServiceType;

beforeAll(async () => {
  ({ ProductAdminService: ProductAdminServiceCtor } = await import('./product-admin.service'));
});

describe('ProductAdminService', () => {
  let service: ProductAdminServiceType;
  let mockSession: {
    withTransaction: jest.Mock<(fn: () => Promise<void>) => Promise<void>>;
    endSession: jest.Mock<() => Promise<void>>;
  };
  let productRepository: {
    startSession: jest.Mock<() => Promise<unknown>>;
    create: jest.Mock<(data: Partial<Product>) => Promise<Product>>;
    insertInitialInventories: jest.Mock<(items: InitialInventoryInput[]) => Promise<void>>;
    findOne: jest.Mock<(filter: Record<string, unknown>) => Promise<Product | null>>;
    findById: jest.Mock<(id: string) => Promise<Product | null>>;
    updateById: jest.Mock<(id: string, update: unknown) => Promise<Product | null>>;
    updateOne: jest.Mock<(filter: Record<string, unknown>, update: unknown, opts?: unknown) => Promise<Product | null>>;
    upsertInventoryStock: jest.Mock<(...args: unknown[]) => Promise<void>>;
    deleteOne: jest.Mock<(filter: Record<string, unknown>) => Promise<Product | null>>;
    deleteInventoriesByProduct: jest.Mock<(...args: unknown[]) => Promise<void>>;
  };
  let mediaService: { deleteFileIfExists: jest.Mock<(url: string) => Promise<void>> };
  let revalidateService: { revalidate: jest.Mock<() => Promise<void>> };

  const productId = new Types.ObjectId();
  const categoryId = new Types.ObjectId();
  const branchId = new Types.ObjectId();

  beforeEach(() => {
    mockSession = {
      withTransaction: jest.fn(async (fn: () => Promise<void>) => {
        await fn();
      }),
      endSession: jest.fn<() => Promise<void>>().mockResolvedValue(undefined),
    };
    productRepository = {
      startSession: jest.fn<() => Promise<unknown>>().mockResolvedValue(mockSession),
      create: jest.fn(),
      insertInitialInventories: jest.fn<() => Promise<void>>().mockResolvedValue(undefined),
      findOne: jest.fn(),
      findById: jest.fn(),
      updateById: jest.fn(),
      updateOne: jest.fn(),
      upsertInventoryStock: jest.fn<() => Promise<void>>().mockResolvedValue(undefined),
      deleteOne: jest.fn(),
      deleteInventoriesByProduct: jest.fn<() => Promise<void>>().mockResolvedValue(undefined),
    };
    mediaService = {
      ensureValidMedia: jest.fn<() => Promise<void>>().mockResolvedValue(undefined),
      deleteFileIfExists: jest.fn<() => Promise<void>>().mockResolvedValue(undefined),
    } as unknown as { deleteFileIfExists: jest.Mock<(url: string) => Promise<void>> };
    revalidateService = {
      revalidate: jest.fn<() => Promise<void>>().mockResolvedValue(undefined),
    };
    const configService = {
      get: jest.fn(() => 'http://localhost:5000'),
    } as unknown as ConfigService;

    service = new ProductAdminServiceCtor(
      productRepository as unknown as ProductRepository,
      mediaService as unknown as MediaService,
      revalidateService as unknown as RevalidateService,
      configService,
    );
  });

  it('tạo Product và Inventory ban đầu trong MongoDB transaction', async () => {
    productRepository.create.mockResolvedValue({
      _id: productId,
      name: 'iPhone 16',
      slug: 'iphone-16',
      images: [],
      category: categoryId,
      brand: 'Apple',
      condition: ProductCondition.NEW,
      warrantyPeriod: '12 tháng',
      ratingsAverage: 0,
      ratingsCount: 0,
      discountDMember: 1,
      tradeInBonus: 0,
      variants: [],
      isActive: true,
    });

    const created = await service.createProduct({
      name: 'iPhone 16',
      category: String(categoryId),
      brand: 'Apple',
      variants: [
        {
          color: 'Đen',
          price: 22990000,
          sku: 'IP16-128-BLK',
          inventory: [{ branch: String(branchId), stock: 10 }],
        },
      ],
    });

    expect(created._id).toEqual(productId);
    expect(mockSession.withTransaction).toHaveBeenCalledTimes(1);
    expect(productRepository.insertInitialInventories).toHaveBeenCalledWith(
      [
        {
          product: productId,
          sku: 'IP16-128-BLK',
          branch: branchId,
          stock: 10,
          lowStockThreshold: 5,
        },
      ],
      mockSession,
    );
    expect(mockSession.endSession).toHaveBeenCalledTimes(1);
  });

  it('ném NotFoundException khi deleteProduct không tìm thấy sản phẩm', async () => {
    productRepository.findOne.mockResolvedValue(null);
    await expect(service.deleteProduct(String(productId))).rejects.toThrow(NotFoundException);
  });

  it('tạo đường dẫn ảnh tương đối /uploads/products/<filename> thay vì file.path tuyệt đối', async () => {
    const { buildProductImages } = await import('./helpers/product-image.helper');
    const images = buildProductImages('iPhone 16', 'http://localhost:5000', undefined, [
      {
        originalname: 'prodimg_0_test.jpg',
        filename: 'product-123.jpg',
        path: '/root/Website_Didongviet/be_didongviet_nestjs/uploads/products/product-123.jpg',
      } as Express.Multer.File,
    ]);

    expect(images).toEqual([
      {
        url: '/uploads/products/product-123.jpg',
        isUploaded: true,
        isThumbnail: true,
        alt: 'iPhone 16',
      },
    ]);
  });

  it('updateProduct ghép variant theo SKU (không theo index) và bọc transaction đồng bộ Inventory', async () => {
    const existingProduct: Product = {
      _id: productId,
      name: 'iPhone 16',
      slug: 'iphone-16',
      images: [],
      category: categoryId,
      brand: 'Apple',
      condition: ProductCondition.NEW,
      warrantyPeriod: '12 tháng',
      ratingsAverage: 0,
      ratingsCount: 0,
      discountDMember: 1,
      tradeInBonus: 0,
      variants: [
        { color: 'Đen', price: 20000000, importPrice: 18000000, sku: 'SKU-A', variantImage: '/uploads/products/a.jpg' },
        { color: 'Trắng', price: 21000000, importPrice: 18500000, sku: 'SKU-B', variantImage: '/uploads/products/b.jpg' },
      ],
      isActive: true,
    };

    productRepository.findOne.mockResolvedValue(existingProduct);
    productRepository.updateOne.mockResolvedValue(existingProduct);

    await service.updateProduct(
      String(productId),
      {
        variants: [
          {
            color: 'Trắng',
            price: 21500000,
            sku: 'SKU-B',
            inventory: [{ branch: String(branchId), stock: 7 }],
          },
        ],
      },
      {
        variantImages: [
          {
            originalname: 'variant_0_newb.jpg',
            filename: 'variant-new-b.jpg',
            path: '/tmp/variant-new-b.jpg',
          } as Express.Multer.File,
        ],
      },
    );

    expect(mockSession.withTransaction).toHaveBeenCalledTimes(1);
    const [, updateDoc] = productRepository.updateOne.mock.calls[0] as [
      unknown,
      { $set: { variants: Array<{ sku: string; variantImage?: string | null }> } },
    ];
    expect(updateDoc.$set.variants[0].sku).toBe('SKU-B');
    expect(updateDoc.$set.variants[0].variantImage).toBe('/uploads/products/variant-new-b.jpg');
    // Phải xóa ảnh cũ của SKU-B (/uploads/products/b.jpg), KHÔNG xóa nhầm ảnh của SKU-A ở index 0
    expect(mediaService.deleteFileIfExists).toHaveBeenCalledWith('/uploads/products/b.jpg');
    expect(mediaService.deleteFileIfExists).not.toHaveBeenCalledWith('/uploads/products/a.jpg');
    expect(productRepository.upsertInventoryStock).toHaveBeenCalledWith(
      productId,
      'SKU-B',
      branchId,
      7,
      mockSession,
    );
    expect(productRepository.deleteInventoriesByProduct).toHaveBeenCalledWith(
      productId,
      ['SKU-B'],
      mockSession,
    );
  });

  it('toggleActive đảo trạng thái isActive và gọi revalidate', async () => {
    productRepository.findById.mockResolvedValue({
      _id: productId,
      isActive: true,
      slug: 'iphone-16',
    } as Product);
    productRepository.updateById.mockResolvedValue({
      _id: productId,
      isActive: false,
      slug: 'iphone-16',
    } as Product);

    const toggled = await service.toggleActive(String(productId));

    expect(toggled.isActive).toBe(false);
    expect(productRepository.updateById).toHaveBeenCalledWith(String(productId), {
      $set: { isActive: false },
    });
    expect(revalidateService.revalidate).toHaveBeenCalled();
  });

  it('tạo sản phẩm thời trang với attributes động và specs không cần ram/rom', async () => {
    productRepository.create.mockImplementation(async (data) => ({
      _id: productId,
      ...data,
    } as Product));

    const created = await service.createProduct({
      name: 'Áo Polo Cotton',
      category: String(categoryId),
      brand: 'Coolmate',
      variants: [
        {
          sku: 'POLO-BLK-M',
          price: 299000,
          attributes: { Màu: 'Đen', Size: 'M' },
        },
      ],
      specs: [
        { label: 'Chất liệu', value: '100% Cotton' },
        { label: 'Xuất xứ', value: 'Việt Nam' },
      ],
    });

    expect(created.variants[0]?.attributes).toEqual({ Màu: 'Đen', Size: 'M' });
    expect(created.variants[0]?.color).toBe('Đen');
    expect(created.variants[0]?.ram).toBeUndefined();
    expect(created.specs).toEqual([
      { label: 'Chất liệu', value: '100% Cotton' },
      { label: 'Xuất xứ', value: 'Việt Nam' },
    ]);
  });
});
