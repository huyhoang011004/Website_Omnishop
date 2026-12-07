import { jest } from '@jest/globals';
import { NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import type { RevalidateService } from '../../../common/services/revalidate.service';
import type { HomeSectionService as HomeSectionServiceType } from './home-section.service';
import type { HomeSectionRepository } from './repositories/home-section.repository';
import type { HomeSection } from './schemas/home-section.schema';

jest.unstable_mockModule('@nestjs/config', () => ({
  ConfigService: class ConfigService {},
}));

let HomeSectionServiceCtor: typeof HomeSectionServiceType;

beforeAll(async () => {
  ({ HomeSectionService: HomeSectionServiceCtor } = await import('./home-section.service'));
});

describe('HomeSectionService', () => {
  let service: HomeSectionServiceType;
  let repository: {
    findAllSorted: jest.Mock<(filter?: Record<string, unknown>) => Promise<HomeSection[]>>;
    findById: jest.Mock<(id: string) => Promise<HomeSection | null>>;
    create: jest.Mock<(payload: Partial<HomeSection>) => Promise<HomeSection>>;
    updateById: jest.Mock<(id: string, update: unknown) => Promise<HomeSection | null>>;
    bulkReorder: jest.Mock<(items: Array<{ id: string; order: number }>) => Promise<void>>;
    deleteById: jest.Mock<(id: string) => Promise<HomeSection | null>>;
  };
  let revalidateService: {
    revalidate: jest.Mock<() => Promise<void>>;
  };

  const sectionId = new Types.ObjectId();

  beforeEach(() => {
    repository = {
      findAllSorted: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
      updateById: jest.fn(),
      bulkReorder: jest.fn<() => Promise<void>>().mockResolvedValue(undefined),
      deleteById: jest.fn(),
    };
    revalidateService = {
      revalidate: jest.fn<() => Promise<void>>().mockResolvedValue(undefined),
    };
    service = new HomeSectionServiceCtor(
      repository as unknown as HomeSectionRepository,
      revalidateService as unknown as RevalidateService,
    );
  });

  it('tạo block trang chủ mới và trigger revalidate', async () => {
    const categoryId = new Types.ObjectId();
    repository.create.mockResolvedValue({
      _id: sectionId,
      title: 'Thời trang Nam',
      category: categoryId,
      brandFilter: ['Coolmate'],
      themeColor: '#111827',
      limit: 8,
      order: 1,
      isActive: true,
    } as HomeSection);

    const created = await service.createSection({
      title: 'Thời trang Nam',
      category: String(categoryId),
      brandFilter: ['Coolmate'],
      themeColor: '#111827',
      limit: 8,
      order: 1,
    });

    expect(created.title).toBe('Thời trang Nam');
    expect(revalidateService.revalidate).toHaveBeenCalledWith({
      tags: ['home-sections'],
      paths: ['/'],
      type: 'home-section',
    });
  });

  it('sắp xếp lại danh sách block và trigger revalidate', async () => {
    repository.findAllSorted.mockResolvedValue([]);
    await service.reorderSections({
      items: [{ id: String(sectionId), order: 2 }],
    });

    expect(repository.bulkReorder).toHaveBeenCalledWith([
      { id: String(sectionId), order: 2 },
    ]);
    expect(revalidateService.revalidate).toHaveBeenCalledTimes(1);
  });

  it('ném NotFoundException khi xóa block không tồn tại', async () => {
    repository.deleteById.mockResolvedValue(null);
    await expect(service.deleteSection(String(sectionId))).rejects.toThrow(NotFoundException);
  });
});
