import { jest } from '@jest/globals';
import { BadRequestException, ValidationPipe } from '@nestjs/common';
import type { RevalidateService } from '../../common/services/revalidate.service';
import { UpdateStoreSettingDto } from './dto/store-setting.dto';
import type { StoreSettingRepository } from './repositories/store-setting.repository';
import type { SettingsService as SettingsServiceType } from './settings.service';

jest.unstable_mockModule('@nestjs/config', () => ({
  ConfigService: class ConfigService {},
}));

let SettingsServiceCtor: typeof SettingsServiceType;

beforeAll(async () => {
  ({ SettingsService: SettingsServiceCtor } = await import('./settings.service'));
});

describe('SettingsService', () => {
  let service: SettingsServiceType;
  let repository: {
    findSingleton: jest.Mock<() => Promise<unknown>>;
    upsertSingleton: jest.Mock<(payload: unknown) => Promise<unknown>>;
  };
  let revalidateService: {
    revalidate: jest.Mock<() => Promise<void>>;
  };

  beforeEach(() => {
    repository = {
      findSingleton: jest.fn(),
      upsertSingleton: jest.fn(),
    };
    revalidateService = {
      revalidate: jest.fn(async () => undefined),
    };
    service = new SettingsServiceCtor(
      repository as unknown as StoreSettingRepository,
      revalidateService as unknown as RevalidateService,
    );
  });

  it('trả về cấu hình mặc định khi database chưa có bản ghi', async () => {
    repository.findSingleton.mockResolvedValue(null);

    const result = await service.getPublicSettings();

    expect(result.storeName).toBe('OmniShop');
    expect(result.freeShippingThreshold).toBe(500000);
    expect(result.defaultShippingFee).toBe(30000);
    expect(result.multiBranchEnabled).toBe(true);
    expect(result.enableTradeIn).toBe(false);
    expect(result.enableStudentVerification).toBe(false);
    expect(result.enableFlashSale).toBe(true);
    expect(result.enableChatbot).toBe(true);
  });

  it('cập nhật settings, làm mới cache và gọi revalidate', async () => {
    repository.findSingleton.mockResolvedValue(null);
    await service.getPublicSettings();

    repository.upsertSingleton.mockResolvedValue({
      storeName: 'Fashion Hub',
      tagline: 'Thời trang tối giản',
      logoUrl: '/uploads/settings/logo.png',
      faviconUrl: '',
      primaryColor: '#111827',
      hotline: '1900.1234',
      supportEmail: 'hello@fashionhub.vn',
      seoTitle: 'Fashion Hub',
      seoDescription: 'Cửa hàng thời trang',
      freeShippingThreshold: 300000,
      defaultShippingFee: 25000,
      multiBranchEnabled: false,
      defaultBranchId: null,
      enableTradeIn: false,
      enableStudentVerification: false,
      enableFlashSale: true,
      enableChatbot: false,
    });

    const updated = await service.updateSettings({
      storeName: 'Fashion Hub',
      primaryColor: '#111827',
      hotline: '1900.1234',
      freeShippingThreshold: 300000,
      defaultShippingFee: 25000,
      multiBranchEnabled: false,
      enableChatbot: false,
    });

    expect(updated.storeName).toBe('Fashion Hub');
    expect(updated.multiBranchEnabled).toBe(false);
    expect(revalidateService.revalidate).toHaveBeenCalledWith({
      tags: ['settings'],
      paths: ['/'],
      type: 'settings',
    });

    const cachedPublic = await service.getPublicSettings();
    expect(cachedPublic.storeName).toBe('Fashion Hub');
    expect(repository.findSingleton).toHaveBeenCalledTimes(1);
  });

  it('báo lỗi khi không có file upload', () => {
    expect(() => service.validateUploadedImage(undefined)).toThrow(BadRequestException);
    expect(
      service.validateUploadedImage({ filename: 'setting-123.png' } as Express.Multer.File),
    ).toBe('/uploads/settings/setting-123.png');
  });

  it('từ chối logoUrl/faviconUrl chứa scheme nguy hiểm (javascript:) trong UpdateStoreSettingDto', async () => {
    const pipe = new ValidationPipe({ whitelist: true, transform: true });
    await expect(
      pipe.transform(
        { logoUrl: 'javascript:alert(1)' },
        { type: 'body', metatype: UpdateStoreSettingDto },
      ),
    ).rejects.toThrow(BadRequestException);

    const valid = (await pipe.transform(
      { logoUrl: '/uploads/settings/logo.png', faviconUrl: 'https://cdn.example.com/fav.ico' },
      { type: 'body', metatype: UpdateStoreSettingDto },
    )) as UpdateStoreSettingDto;
    expect(valid.logoUrl).toBe('/uploads/settings/logo.png');
  });
});
