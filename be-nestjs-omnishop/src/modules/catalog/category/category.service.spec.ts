import { jest } from '@jest/globals';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import type { RevalidateService } from '../../../common/services/revalidate.service';
import type { CategoryService as CategoryServiceType } from './category.service';
import type { CategoryRepository } from './repositories/category.repository';
import type { Category } from './schemas/category.schema';

jest.unstable_mockModule('@nestjs/config', () => ({
  ConfigService: class ConfigService {},
}));

let CategoryServiceCtor: typeof CategoryServiceType;

beforeAll(async () => {
  ({ CategoryService: CategoryServiceCtor } = await import('./category.service'));
});

function makeCategory(overrides: Partial<Category> = {}): Category {
  return {
    _id: new Types.ObjectId(),
    name: 'Danh mục mẫu',
    parentCategory: null,
    ancestors: [],
    brands: [],
    variantAttributes: [],
    specTemplates: [],
    faqs: [],
    displayOrder: 0,
    isActive: true,
    slug: 'danh-muc-mau',
    ...overrides,
  };
}

describe('CategoryService', () => {
  let service: CategoryServiceType;
  let repository: {
    findAllSorted: jest.Mock<() => Promise<Category[]>>;
    findBySlugPopulated: jest.Mock<(slug: string) => Promise<Category | null>>;
    findByIdPopulated: jest.Mock<(id: string) => Promise<Category | null>>;
    findBySlug: jest.Mock<(slug: string) => Promise<Category | null>>;
    findChildren: jest.Mock<(parentId: Types.ObjectId) => Promise<Category[]>>;
    hasChildren: jest.Mock<(parentId: Types.ObjectId) => Promise<boolean>>;
    findById: jest.Mock<(id: string) => Promise<Category | null>>;
    create: jest.Mock<(data: Partial<Category>) => Promise<Category>>;
    updateById: jest.Mock<(id: string | Types.ObjectId, update: unknown) => Promise<Category | null>>;
    deleteById: jest.Mock<(id: string) => Promise<Category | null>>;
  };
  let revalidateService: {
    revalidate: jest.Mock<() => Promise<void>>;
  };

  const rootId = new Types.ObjectId();
  const childId = new Types.ObjectId();

  beforeEach(() => {
    repository = {
      findAllSorted: jest.fn(),
      findBySlugPopulated: jest.fn(),
      findByIdPopulated: jest.fn(),
      findBySlug: jest.fn(),
      findChildren: jest.fn(),
      hasChildren: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
      updateById: jest.fn(),
      deleteById: jest.fn(),
    };

    revalidateService = {
      revalidate: jest.fn<() => Promise<void>>().mockResolvedValue(undefined),
    };

    service = new CategoryServiceCtor(
      repository as unknown as CategoryRepository,
      revalidateService as unknown as RevalidateService,
    );
  });

  it('xây dựng cây danh mục đúng cấu trúc cha-con', async () => {
    repository.findAllSorted.mockResolvedValue([
      makeCategory({
        _id: rootId,
        name: 'Điện thoại',
        slug: 'dien-thoai',
        brands: ['Apple'],
        displayOrder: 1,
      }),
      makeCategory({
        _id: childId,
        name: 'iPhone',
        slug: 'iphone',
        parentCategory: rootId,
        ancestors: [rootId],
        displayOrder: 1,
      }),
    ]);

    const tree = await service.getCategoryTree();
    expect(tree).toHaveLength(1);
    expect(tree[0].name).toBe('Điện thoại');
    expect(tree[0].children).toHaveLength(1);
    expect(tree[0].children[0].name).toBe('iPhone');
  });

  it('tự động tính ancestors khi tạo danh mục con', async () => {
    const grandParentId = new Types.ObjectId();
    repository.findById.mockResolvedValue(
      makeCategory({
        _id: rootId,
        name: 'Điện thoại',
        ancestors: [grandParentId],
      }),
    );
    repository.create.mockImplementation(async (data) =>
      makeCategory({
        ...data,
        _id: childId,
      }),
    );

    const created = await service.create({
      name: 'iPhone 16',
      parentCategory: String(rootId),
    });

    expect(created.slug).toBe('iphone-16');
    expect(created.ancestors).toEqual([grandParentId, rootId]);
    expect(revalidateService.revalidate).toHaveBeenCalledWith({
      tags: ['categories'],
      paths: ['/'],
    });
  });

  it('cập nhật ancestors của các danh mục con khi đổi parentCategory', async () => {
    const newParentId = new Types.ObjectId();
    const grandChildId = new Types.ObjectId();

    repository.findById
      .mockResolvedValueOnce(
        makeCategory({
          _id: rootId,
          name: 'iPhone',
          parentCategory: null,
          ancestors: [],
        }),
      )
      .mockResolvedValueOnce(
        makeCategory({
          _id: newParentId,
          name: 'Điện thoại',
          ancestors: [],
        }),
      );

    repository.updateById.mockResolvedValue(
      makeCategory({
        _id: rootId,
        name: 'iPhone',
        slug: 'iphone',
        parentCategory: newParentId,
        ancestors: [newParentId],
      }),
    );

    repository.findChildren
      .mockResolvedValueOnce([makeCategory({ _id: grandChildId, name: 'iPhone 16' })])
      .mockResolvedValueOnce([]);

    await service.update(String(rootId), { parentCategory: String(newParentId) });

    expect(repository.updateById).toHaveBeenCalledWith(grandChildId, {
      $set: { ancestors: [newParentId, rootId] },
    });
  });

  it('không cho phép xóa danh mục đang có danh mục con', async () => {
    repository.findById.mockResolvedValue(makeCategory({ _id: rootId, name: 'Điện thoại' }));
    repository.hasChildren.mockResolvedValue(true);

    await expect(service.delete(String(rootId))).rejects.toThrow(BadRequestException);
    expect(repository.deleteById).not.toHaveBeenCalled();
  });

  it('ném NotFoundException khi getBySlug không tồn tại', async () => {
    repository.findBySlugPopulated.mockResolvedValue(null);
    await expect(service.getBySlug('khong-ton-tai')).rejects.toThrow(NotFoundException);
  });

  it('ném NotFoundException khi tạo danh mục với parentCategory không tồn tại', async () => {
    repository.findById.mockResolvedValue(null);
    await expect(
      service.create({
        name: 'iPhone 16',
        parentCategory: String(rootId),
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('lưu và trả về variantAttributes, specTemplates, SEO và faqs cho danh mục đa ngành', async () => {
    const createdCat = makeCategory({
      _id: rootId,
      name: 'Áo thun',
      slug: 'ao-thun',
      variantAttributes: ['Màu sắc', 'Size'],
      specTemplates: ['Chất liệu', 'Xuất xứ'],
      iconName: 'Shirt',
      seoTitle: 'Áo thun chính hãng',
      seoContent: 'Mô tả SEO',
      faqs: [{ question: 'Giặt máy được không?', answer: 'Có' }],
    });
    repository.create.mockResolvedValue(createdCat);

    const created = await service.create({
      name: 'Áo thun',
      variantAttributes: ['Màu sắc', 'Size'],
      specTemplates: ['Chất liệu', 'Xuất xứ'],
      iconName: 'Shirt',
      seoTitle: 'Áo thun chính hãng',
      seoContent: 'Mô tả SEO',
      faqs: [{ question: 'Giặt máy được không?', answer: 'Có' }],
    });

    expect(created.variantAttributes).toEqual(['Màu sắc', 'Size']);
    expect(created.specTemplates).toEqual(['Chất liệu', 'Xuất xứ']);
    expect(created.faqs).toHaveLength(1);
  });

  it('cập nhật đầy đủ variantAttributes, specTemplates, iconName, SEO và faqs trong update()', async () => {
    const existing = makeCategory({ _id: rootId, name: 'Áo thun', slug: 'ao-thun' });
    repository.findById.mockResolvedValue(existing);
    repository.updateById.mockResolvedValue({
      ...existing,
      variantAttributes: ['Màu', 'Size'],
      specTemplates: ['Chất liệu'],
      iconName: 'Shirt',
      seoTitle: 'SEO mới',
      seoContent: 'Nội dung SEO mới',
      faqs: [{ question: 'Đổi trả?', answer: '7 ngày' }],
    });

    const updated = await service.update(String(rootId), {
      description: 'Mô tả ngành hàng thời trang',
      variantAttributes: ['Màu', 'Size'],
      specTemplates: ['Chất liệu'],
      iconName: 'Shirt',
      seoTitle: 'SEO mới',
      seoContent: 'Nội dung SEO mới',
      faqs: [{ question: 'Đổi trả?', answer: '7 ngày' }],
    });

    expect(repository.updateById).toHaveBeenCalledWith(String(rootId), {
      $set: expect.objectContaining({
        description: 'Mô tả ngành hàng thời trang',
        variantAttributes: ['Màu', 'Size'],
        specTemplates: ['Chất liệu'],
        iconName: 'Shirt',
        seoTitle: 'SEO mới',
        seoContent: 'Nội dung SEO mới',
        faqs: [{ question: 'Đổi trả?', answer: '7 ngày' }],
      }),
    });
    expect(updated.seoTitle).toBe('SEO mới');
  });
});
