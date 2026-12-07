import { jest } from '@jest/globals';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import * as fs from 'fs';
import { Types } from 'mongoose';
import * as path from 'path';
import type { RevalidateService } from '../../../common/services/revalidate.service';
import { MediaService } from '../../../common/utils/media.service';
import { createImageUploadOptions } from '../../../common/utils/upload.config';
import type { BannerService as BannerServiceType } from './banner.service';
import type { BannerRepository } from './repositories/banner.repository';
import { Banner, BannerPosition } from './schemas/banner.schema';

jest.unstable_mockModule('@nestjs/config', () => ({
  ConfigService: class ConfigService {},
}));

let BannerServiceCtor: typeof BannerServiceType;

beforeAll(async () => {
  ({ BannerService: BannerServiceCtor } = await import('./banner.service'));
});

describe('BannerService', () => {
  let service: BannerServiceType;
  let bannerRepository: {
    findAllSorted: jest.Mock<(...args: unknown[]) => Promise<Banner[]>>;
    findById: jest.Mock<(...args: unknown[]) => Promise<Banner | null>>;
    create: jest.Mock<(...args: unknown[]) => Promise<Banner>>;
    updateById: jest.Mock<(...args: unknown[]) => Promise<Banner | null>>;
    deleteById: jest.Mock<(...args: unknown[]) => Promise<Banner | null>>;
  };
  let mediaService: {
    validateMagicBytes: jest.Mock<(...args: unknown[]) => Promise<boolean>>;
    deleteFileIfExists: jest.Mock<(...args: unknown[]) => Promise<void>>;
  };
  let revalidateService: {
    revalidate: jest.Mock<(...args: unknown[]) => Promise<void>>;
  };

  const sampleBanner: Banner = {
    _id: new Types.ObjectId(),
    title: 'iPhone 17 Pro Max',
    imageUrl: '/uploads/banners/hero.avif',
    link: '/iphone-17-pro-max',
    position: BannerPosition.CAROUSEL,
    isActive: true,
    order: 1,
  };

  beforeEach(() => {
    bannerRepository = {
      findAllSorted: jest.fn<(...args: unknown[]) => Promise<Banner[]>>(),
      findById: jest.fn<(...args: unknown[]) => Promise<Banner | null>>(),
      create: jest.fn<(...args: unknown[]) => Promise<Banner>>(),
      updateById: jest.fn<(...args: unknown[]) => Promise<Banner | null>>(),
      deleteById: jest.fn<(...args: unknown[]) => Promise<Banner | null>>(),
    };
    mediaService = {
      validateMagicBytes: jest.fn<(...args: unknown[]) => Promise<boolean>>(),
      deleteFileIfExists: jest.fn<(...args: unknown[]) => Promise<void>>().mockResolvedValue(undefined),
    };
    revalidateService = {
      revalidate: jest.fn<(...args: unknown[]) => Promise<void>>().mockResolvedValue(undefined),
    };

    service = new BannerServiceCtor(
      bannerRepository as unknown as BannerRepository,
      mediaService as unknown as MediaService,
      revalidateService as unknown as RevalidateService,
    );
  });

  it('lọc danh sách banner theo isActive và position', async () => {
    bannerRepository.findAllSorted.mockResolvedValue([sampleBanner]);

    const result = await service.getAllBanners({
      isActive: 'true',
      position: BannerPosition.CAROUSEL,
    });

    expect(bannerRepository.findAllSorted).toHaveBeenCalledWith({
      isActive: true,
      position: BannerPosition.CAROUSEL,
    });
    expect(result).toEqual([sampleBanner]);
  });

  it('ném NotFoundException khi không tìm thấy banner theo id', async () => {
    bannerRepository.findById.mockResolvedValue(null);

    await expect(service.getBannerById(String(sampleBanner._id))).rejects.toThrow(
      NotFoundException,
    );
  });

  it('tạo banner mới và gọi revalidate Next.js', async () => {
    bannerRepository.create.mockResolvedValue(sampleBanner);

    const created = await service.createBanner({
      title: sampleBanner.title,
      imageUrl: sampleBanner.imageUrl,
      position: BannerPosition.CAROUSEL,
    });

    expect(created).toEqual(sampleBanner);
    expect(revalidateService.revalidate).toHaveBeenCalledWith({
      tags: ['banners'],
      paths: ['/'],
    });
  });

  it('cập nhật banner và gọi revalidate Next.js', async () => {
    bannerRepository.updateById.mockResolvedValue(sampleBanner);

    const updated = await service.updateBanner(String(sampleBanner._id), {
      title: 'Updated',
    });

    expect(updated).toEqual(sampleBanner);
    expect(revalidateService.revalidate).toHaveBeenCalledWith({
      tags: ['banners'],
      paths: ['/'],
    });
  });

  it('xóa banner và gọi revalidate Next.js', async () => {
    bannerRepository.deleteById.mockResolvedValue(sampleBanner);

    await service.deleteBanner(String(sampleBanner._id));

    expect(revalidateService.revalidate).toHaveBeenCalledWith({
      tags: ['banners'],
      paths: ['/'],
    });
  });

  describe('[Spec-locked Test] Upload & validateMagicBytes', () => {
    it('từ chối file .svg và .html tại Multer fileFilter', () => {
      const options = createImageUploadOptions('banners', 'banner', 5);
      const fileFilter = options.fileFilter;
      expect(fileFilter).toBeDefined();

      const svgResult: Array<{ err: Error | null; accept: boolean }> = [];
      fileFilter?.(
        {} as never,
        { originalname: 'xss.svg', mimetype: 'image/svg+xml' } as Express.Multer.File,
        (err, accept) => svgResult.push({ err, accept }),
      );
      expect(svgResult[0].err).toBeInstanceOf(BadRequestException);
      expect(svgResult[0].accept).toBe(false);

      const htmlResult: Array<{ err: Error | null; accept: boolean }> = [];
      fileFilter?.(
        {} as never,
        { originalname: 'payload.html', mimetype: 'text/html' } as Express.Multer.File,
        (err, accept) => htmlResult.push({ err, accept }),
      );
      expect(htmlResult[0].err).toBeInstanceOf(BadRequestException);
      expect(htmlResult[0].accept).toBe(false);
    });

    it('từ chối file giả MIME (.jpg nhưng nội dung SVG/HTML) qua MediaService.validateMagicBytes và xóa file', async () => {
      const realMediaService = new MediaService();
      const bannersDir = path.join(process.cwd(), 'uploads', 'banners');
      await fs.promises.mkdir(bannersDir, { recursive: true });
      const tmpFile = path.join(bannersDir, `fake-banner-${Date.now()}.jpg`);
      await fs.promises.writeFile(tmpFile, '<svg onload="alert(1)"></svg>', 'utf8');

      try {
        const realService = new BannerServiceCtor(
          bannerRepository as unknown as BannerRepository,
          realMediaService,
          revalidateService as unknown as RevalidateService,
        );

        await expect(
          realService.validateUploadedBanner({
            path: tmpFile,
            filename: path.basename(tmpFile),
          } as Express.Multer.File),
        ).rejects.toThrow(BadRequestException);

        expect(fs.existsSync(tmpFile)).toBe(false);
      } finally {
        if (fs.existsSync(tmpFile)) {
          await fs.promises.unlink(tmpFile);
        }
      }
    });

    it('chấp nhận ảnh hợp lệ và trả về /uploads/banners/<filename>', async () => {
      mediaService.validateMagicBytes.mockResolvedValue(true);

      const url = await service.validateUploadedBanner({
        path: '/tmp/banner-123.webp',
        filename: 'banner-123.webp',
      } as Express.Multer.File);

      expect(mediaService.validateMagicBytes).toHaveBeenCalledWith('/tmp/banner-123.webp', [
        'image',
      ]);
      expect(url).toBe('/uploads/banners/banner-123.webp');
    });
  });
});
