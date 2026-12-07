import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { RevalidateService } from '../../../common/services/revalidate.service';
import { MediaService } from '../../../common/utils/media.service';
import { CreateBannerDto, QueryBannerDto, UpdateBannerDto } from './dto/banner.dto';
import { BannerRepository } from './repositories/banner.repository';
import { Banner } from './schemas/banner.schema';

@Injectable()
export class BannerService {
  constructor(
    private readonly bannerRepository: BannerRepository,
    private readonly mediaService: MediaService,
    private readonly revalidateService: RevalidateService,
  ) {}

  async getAllBanners(query: QueryBannerDto): Promise<Banner[]> {
    const filter: Record<string, unknown> = {};
    if (query.isActive !== undefined) {
      filter.isActive = query.isActive === 'true';
    }
    if (query.position) {
      filter.position = query.position;
    }

    return this.bannerRepository.findAllSorted(filter);
  }

  async getBannerById(id: string): Promise<Banner> {
    const banner = await this.bannerRepository.findById(id);
    if (!banner) {
      throw new NotFoundException('Banner không tồn tại');
    }
    return banner;
  }

  async createBanner(dto: CreateBannerDto): Promise<Banner> {
    const banner = await this.bannerRepository.create({
      title: dto.title,
      imageUrl: dto.imageUrl,
      link: dto.link ?? '/',
      position: dto.position,
      isActive: dto.isActive ?? true,
      order: dto.order ?? 0,
    });
    void this.revalidateService.revalidate({ tags: ['banners'], paths: ['/'] });
    return banner;
  }

  async updateBanner(id: string, dto: UpdateBannerDto): Promise<Banner> {
    const updatePayload: Partial<Banner> = {};
    if (dto.title !== undefined) updatePayload.title = dto.title;
    if (dto.imageUrl !== undefined) updatePayload.imageUrl = dto.imageUrl;
    if (dto.link !== undefined) updatePayload.link = dto.link;
    if (dto.position !== undefined) updatePayload.position = dto.position;
    if (dto.isActive !== undefined) updatePayload.isActive = dto.isActive;
    if (dto.order !== undefined) updatePayload.order = dto.order;

    const banner = await this.bannerRepository.updateById(id, updatePayload);
    if (!banner) {
      throw new NotFoundException('Banner không tồn tại');
    }
    void this.revalidateService.revalidate({ tags: ['banners'], paths: ['/'] });
    return banner;
  }

  async deleteBanner(id: string): Promise<void> {
    const banner = await this.bannerRepository.deleteById(id);
    if (!banner) {
      throw new NotFoundException('Banner không tồn tại');
    }
    void this.revalidateService.revalidate({ tags: ['banners'], paths: ['/'] });
  }

  /**
   * Kiểm tra magic-bytes thực tế của file ảnh banner sau khi Multer lưu xuống đĩa.
   */
  async validateUploadedBanner(file?: Express.Multer.File): Promise<string> {
    if (!file) {
      throw new BadRequestException('Vui lòng tải lên ảnh banner');
    }

    const isValidImage = await this.mediaService.validateMagicBytes(file.path, ['image']);
    if (!isValidImage) {
      await this.mediaService.deleteFileIfExists(file.path);
      throw new BadRequestException('Định dạng file không hợp lệ hoặc bị giả mạo');
    }

    return `/uploads/banners/${file.filename}`;
  }
}
