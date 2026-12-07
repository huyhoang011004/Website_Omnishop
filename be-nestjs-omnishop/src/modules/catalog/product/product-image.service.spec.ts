import { jest } from '@jest/globals';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import type { RevalidateService } from '../../../common/services/revalidate.service';
import type { MediaService } from '../../../common/utils/media.service';
import type { ProductImageService as ProductImageServiceType } from './product-image.service';
import type { ProductRepository } from './repositories/product.repository';
import { ProductCondition, type Product } from './schemas/product.schema';

jest.unstable_mockModule('@nestjs/config', () => ({
  ConfigService: class ConfigService {},
}));

let ProductImageServiceCtor: typeof ProductImageServiceType;

beforeAll(async () => {
  ({ ProductImageService: ProductImageServiceCtor } = await import('./product-image.service'));
});

describe('ProductImageService', () => {
  let service: ProductImageServiceType;
  let productRepository: {
    findById: jest.Mock<(id: string) => Promise<Product | null>>;
    updateById: jest.Mock<(id: string, update: unknown) => Promise<Product | null>>;
  };
  let mediaService: {
    ensureValidMedia: jest.Mock<(path: string, kinds: string[]) => Promise<void>>;
    deleteFileIfExists: jest.Mock<(url: string) => Promise<void>>;
  };
  let revalidateService: {
    revalidate: jest.Mock<() => Promise<void>>;
  };

  const productId = new Types.ObjectId();
  const img1Id = new Types.ObjectId();
  const img2Id = new Types.ObjectId();

  const makeProduct = (): Product => ({
    _id: productId,
    name: 'iPhone 16',
    slug: 'iphone-16',
    images: [
      { _id: img1Id, url: '/uploads/products/img1.jpg', isUploaded: true, isThumbnail: true, alt: 'a1' },
      { _id: img2Id, url: '/uploads/products/img2.jpg', isUploaded: true, isThumbnail: false, alt: 'a2' },
    ],
    category: new Types.ObjectId(),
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

  beforeEach(() => {
    productRepository = {
      findById: jest.fn(),
      updateById: jest.fn(),
    };
    mediaService = {
      ensureValidMedia: jest.fn<() => Promise<void>>().mockResolvedValue(undefined),
      deleteFileIfExists: jest.fn<() => Promise<void>>().mockResolvedValue(undefined),
    };
    revalidateService = {
      revalidate: jest.fn<() => Promise<void>>().mockResolvedValue(undefined),
    };

    service = new ProductImageServiceCtor(
      productRepository as unknown as ProductRepository,
      mediaService as unknown as MediaService,
      revalidateService as unknown as RevalidateService,
    );
  });

  it('updateProductImage đặt thumbnail mới và xóa thumbnail ở các ảnh còn lại', async () => {
    const product = makeProduct();
    productRepository.findById.mockResolvedValue(product);
    productRepository.updateById.mockResolvedValue(product);

    await service.updateProductImage(String(productId), String(img2Id), {
      isThumbnail: true,
      alt: 'Ảnh chính',
    });

    const [, updatePayload] = productRepository.updateById.mock.calls[0] as [
      string,
      { $set: { images: Array<{ _id: Types.ObjectId; isThumbnail: boolean; alt: string }> } },
    ];
    expect(updatePayload.$set.images[0].isThumbnail).toBe(false);
    expect(updatePayload.$set.images[1].isThumbnail).toBe(true);
    expect(updatePayload.$set.images[1].alt).toBe('Ảnh chính');
    expect(revalidateService.revalidate).toHaveBeenCalled();
  });

  it('updateProductImage thay file ảnh mới sau khi validateMagicBytes và xóa file cũ', async () => {
    const product = makeProduct();
    productRepository.findById.mockResolvedValue(product);
    productRepository.updateById.mockResolvedValue(product);

    await service.updateProductImage(
      String(productId),
      String(img1Id),
      {},
      { path: '/tmp/new.jpg', filename: 'new.jpg' } as Express.Multer.File,
    );

    expect(mediaService.ensureValidMedia).toHaveBeenCalledWith('/tmp/new.jpg', ['image']);
    expect(mediaService.deleteFileIfExists).toHaveBeenCalledWith('/uploads/products/img1.jpg');
  });

  it('deleteProductImage xóa ảnh khỏi product và xóa file vật lý', async () => {
    const product = makeProduct();
    productRepository.findById.mockResolvedValue(product);
    productRepository.updateById.mockResolvedValue({ ...product, images: [product.images[1]] });

    const res = await service.deleteProductImage(String(productId), String(img1Id));

    expect(res.images).toHaveLength(1);
    expect(mediaService.deleteFileIfExists).toHaveBeenCalledWith('/uploads/products/img1.jpg');
    expect(revalidateService.revalidate).toHaveBeenCalled();
  });

  it('deleteProductImage ném NotFoundException khi không tìm thấy imageId', async () => {
    productRepository.findById.mockResolvedValue(makeProduct());
    await expect(
      service.deleteProductImage(String(productId), String(new Types.ObjectId())),
    ).rejects.toThrow(NotFoundException);
  });

  it('reorderProductImages sắp xếp lại thứ tự ảnh và ném BadRequestException nếu danh sách rỗng hoặc sai imageId', async () => {
    await expect(service.reorderProductImages(String(productId), [])).rejects.toThrow(
      BadRequestException,
    );

    const product = makeProduct();
    productRepository.findById.mockResolvedValue(product);
    productRepository.updateById.mockResolvedValue(product);

    await service.reorderProductImages(String(productId), [
      { imageId: String(img2Id), order: 0 },
      { imageId: String(img1Id), order: 1 },
    ]);

    const [, updatePayload] = productRepository.updateById.mock.calls[0] as [
      string,
      { $set: { images: Array<{ _id: Types.ObjectId }> } },
    ];
    expect(updatePayload.$set.images.map((i) => i._id)).toEqual([img2Id, img1Id]);

    await expect(
      service.reorderProductImages(String(productId), [
        { imageId: String(new Types.ObjectId()), order: 0 },
      ]),
    ).rejects.toThrow(BadRequestException);
  });
});
