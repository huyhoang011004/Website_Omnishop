import { BadRequestException, Injectable } from '@nestjs/common';
import { RevalidateService } from '../../common/services/revalidate.service';
import { UpdateStoreSettingDto } from './dto/store-setting.dto';
import { StoreSettingRepository } from './repositories/store-setting.repository';
import { StoreSetting } from './schemas/store-setting.schema';

export interface StoreSettingsView {
  storeName: string;
  tagline: string;
  logoUrl: string;
  faviconUrl: string;
  primaryColor: string;
  hotline: string;
  supportEmail: string;
  seoTitle: string;
  seoDescription: string;
  freeShippingThreshold: number;
  defaultShippingFee: number;
  multiBranchEnabled: boolean;
  defaultBranchId: string | null;
  enableTradeIn: boolean;
  enableStudentVerification: boolean;
  enableFlashSale: boolean;
  enableChatbot: boolean;
}

const DEFAULT_SETTINGS_VIEW: StoreSettingsView = {
  storeName: 'OmniShop',
  tagline: 'Nền tảng mua sắm trực tuyến',
  logoUrl: '',
  faviconUrl: '',
  primaryColor: '#be1e2d',
  hotline: '1800.6018',
  supportEmail: 'support@omnishop.vn',
  seoTitle: '',
  seoDescription: '',
  freeShippingThreshold: 500000,
  defaultShippingFee: 30000,
  multiBranchEnabled: true,
  defaultBranchId: null,
  enableTradeIn: false,
  enableStudentVerification: false,
  enableFlashSale: true,
  enableChatbot: true,
};

@Injectable()
export class SettingsService {
  private cachedSettings: StoreSettingsView | null = null;

  constructor(
    private readonly storeSettingRepository: StoreSettingRepository,
    private readonly revalidateService: RevalidateService,
  ) {}

  private toView(setting: StoreSetting | null): StoreSettingsView {
    if (!setting) {
      return { ...DEFAULT_SETTINGS_VIEW };
    }
    return {
      storeName: setting.storeName || DEFAULT_SETTINGS_VIEW.storeName,
      tagline: setting.tagline ?? DEFAULT_SETTINGS_VIEW.tagline,
      logoUrl: setting.logoUrl ?? '',
      faviconUrl: setting.faviconUrl ?? '',
      primaryColor: setting.primaryColor || DEFAULT_SETTINGS_VIEW.primaryColor,
      hotline: setting.hotline ?? DEFAULT_SETTINGS_VIEW.hotline,
      supportEmail: setting.supportEmail ?? DEFAULT_SETTINGS_VIEW.supportEmail,
      seoTitle: setting.seoTitle ?? '',
      seoDescription: setting.seoDescription ?? '',
      freeShippingThreshold:
        typeof setting.freeShippingThreshold === 'number'
          ? setting.freeShippingThreshold
          : DEFAULT_SETTINGS_VIEW.freeShippingThreshold,
      defaultShippingFee:
        typeof setting.defaultShippingFee === 'number'
          ? setting.defaultShippingFee
          : DEFAULT_SETTINGS_VIEW.defaultShippingFee,
      multiBranchEnabled: setting.multiBranchEnabled ?? true,
      defaultBranchId: setting.defaultBranchId ? String(setting.defaultBranchId) : null,
      enableTradeIn: setting.enableTradeIn ?? false,
      enableStudentVerification: setting.enableStudentVerification ?? false,
      enableFlashSale: setting.enableFlashSale ?? true,
      enableChatbot: setting.enableChatbot ?? true,
    };
  }

  async getPublicSettings(): Promise<StoreSettingsView> {
    if (this.cachedSettings) {
      return this.cachedSettings;
    }
    const existing = await this.storeSettingRepository.findSingleton();
    const view = this.toView(existing);
    this.cachedSettings = view;
    return view;
  }

  async getAdminSettings(): Promise<StoreSettingsView> {
    const existing = await this.storeSettingRepository.findSingleton();
    const view = this.toView(existing);
    this.cachedSettings = view;
    return view;
  }

  async updateSettings(dto: UpdateStoreSettingDto): Promise<StoreSettingsView> {
    const payload: Partial<StoreSetting> = {
      ...dto,
      ...(dto.defaultBranchId === '' ? { defaultBranchId: null } : {}),
    };
    const updated = await this.storeSettingRepository.upsertSingleton(payload);
    const view = this.toView(updated);
    this.cachedSettings = view;

    void this.revalidateService.revalidate({
      tags: ['settings'],
      paths: ['/'],
      type: 'settings',
    });

    return view;
  }

  validateUploadedImage(file?: Express.Multer.File): string {
    if (!file) {
      throw new BadRequestException('Vui lòng chọn file ảnh hợp lệ để tải lên');
    }
    return `/uploads/settings/${file.filename}`;
  }
}
