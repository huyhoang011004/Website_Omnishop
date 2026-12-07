import { Injectable, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { RevalidateService } from '../../../common/services/revalidate.service';
import {
  CreateHomeSectionDto,
  ReorderHomeSectionsDto,
  UpdateHomeSectionDto,
} from './dto/home-section.dto';
import { HomeSectionRepository } from './repositories/home-section.repository';
import { HomeSection } from './schemas/home-section.schema';

@Injectable()
export class HomeSectionService {
  constructor(
    private readonly homeSectionRepository: HomeSectionRepository,
    private readonly revalidateService: RevalidateService,
  ) {}

  private triggerRevalidate(): void {
    void this.revalidateService.revalidate({
      tags: ['home-sections'],
      paths: ['/'],
      type: 'home-section',
    });
  }

  async getPublicSections(): Promise<HomeSection[]> {
    return this.homeSectionRepository.findAllSorted({ isActive: true });
  }

  async getAllSections(): Promise<HomeSection[]> {
    return this.homeSectionRepository.findAllSorted({});
  }

  async getSectionById(id: string): Promise<HomeSection> {
    const found = await this.homeSectionRepository.findById(id);
    if (!found) {
      throw new NotFoundException('Không tìm thấy block trang chủ');
    }
    return found;
  }

  async createSection(dto: CreateHomeSectionDto): Promise<HomeSection> {
    const created = await this.homeSectionRepository.create({
      title: dto.title,
      subtitle: dto.subtitle ?? '',
      category: dto.category ? new Types.ObjectId(dto.category) : null,
      brandFilter: dto.brandFilter ?? [],
      themeColor: dto.themeColor ?? '#be1e2d',
      limit: dto.limit ?? 10,
      order: dto.order ?? 0,
      isActive: dto.isActive ?? true,
    });
    this.triggerRevalidate();
    return created;
  }

  async updateSection(id: string, dto: UpdateHomeSectionDto): Promise<HomeSection> {
    const updatePayload: Record<string, unknown> = {
      ...(dto.title !== undefined ? { title: dto.title } : {}),
      ...(dto.subtitle !== undefined ? { subtitle: dto.subtitle } : {}),
      ...(dto.category !== undefined
        ? { category: dto.category ? new Types.ObjectId(dto.category) : null }
        : {}),
      ...(dto.brandFilter !== undefined ? { brandFilter: dto.brandFilter } : {}),
      ...(dto.themeColor !== undefined ? { themeColor: dto.themeColor } : {}),
      ...(dto.limit !== undefined ? { limit: dto.limit } : {}),
      ...(dto.order !== undefined ? { order: dto.order } : {}),
      ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
    };

    const updated = await this.homeSectionRepository.updateById(id, { $set: updatePayload });
    if (!updated) {
      throw new NotFoundException('Không tìm thấy block trang chủ');
    }
    this.triggerRevalidate();
    return updated;
  }

  async reorderSections(dto: ReorderHomeSectionsDto): Promise<HomeSection[]> {
    await this.homeSectionRepository.bulkReorder(dto.items);
    this.triggerRevalidate();
    return this.getAllSections();
  }

  async deleteSection(id: string): Promise<void> {
    const deleted = await this.homeSectionRepository.deleteById(id);
    if (!deleted) {
      throw new NotFoundException('Không tìm thấy block trang chủ');
    }
    this.triggerRevalidate();
  }
}
