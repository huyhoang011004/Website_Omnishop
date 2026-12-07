import { jest } from '@jest/globals';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import type { PaginatedResult } from '../../../common/repositories/base.repository';
import type { RevalidateService } from '../../../common/services/revalidate.service';
import { Account, AccountRole } from '../../auth-user/account/schemas/account.schema';
import type { BlogService as BlogServiceType } from './blog.service';
import type { BlogRepository } from './repositories/blog.repository';
import { Blog, BlogCategory, BlogStatus } from './schemas/blog.schema';

jest.unstable_mockModule('@nestjs/config', () => ({
  ConfigService: class ConfigService {},
}));

let BlogServiceCtor: typeof BlogServiceType;

beforeAll(async () => {
  ({ BlogService: BlogServiceCtor } = await import('./blog.service'));
});

describe('BlogService', () => {
  let service: BlogServiceType;
  let blogRepository: {
    findPaginatedBlogs: jest.Mock<(...args: unknown[]) => Promise<PaginatedResult<Blog>>>;
    findPublishedBySlugAndIncrementViews: jest.Mock<(...args: unknown[]) => Promise<Blog | null>>;
    findRelatedPublished: jest.Mock<(...args: unknown[]) => Promise<Blog[]>>;
    findBySlug: jest.Mock<(...args: unknown[]) => Promise<Blog | null>>;
    findById: jest.Mock<(...args: unknown[]) => Promise<Blog | null>>;
    create: jest.Mock<(...args: unknown[]) => Promise<Blog>>;
    updateById: jest.Mock<(...args: unknown[]) => Promise<Blog | null>>;
    deleteById: jest.Mock<(...args: unknown[]) => Promise<Blog | null>>;
  };
  let revalidateService: {
    revalidate: jest.Mock<(...args: unknown[]) => Promise<void>>;
  };

  const authorId = new Types.ObjectId();
  const sampleBlog: Blog = {
    _id: new Types.ObjectId(),
    title: 'Đánh giá iPhone 17 Pro Max',
    slug: 'danh-gia-iphone-17-pro-max',
    content: '<p>Nội dung chi tiết</p>',
    summary: 'Tóm tắt ngắn gọn',
    author: authorId,
    category: BlogCategory.REVIEW,
    featuredImage: '/uploads/blogs/iphone.jpg',
    relatedProducts: [],
    status: BlogStatus.PUBLISHED,
    views: 10,
    tags: ['iphone'],
    metaTitle: 'Đánh giá iPhone 17 Pro Max',
    metaDescription: 'Tóm tắt ngắn gọn',
    isActive: true,
  };

  beforeEach(() => {
    blogRepository = {
      findPaginatedBlogs: jest.fn<(...args: unknown[]) => Promise<PaginatedResult<Blog>>>(),
      findPublishedBySlugAndIncrementViews: jest.fn<(...args: unknown[]) => Promise<Blog | null>>(),
      findRelatedPublished: jest.fn<(...args: unknown[]) => Promise<Blog[]>>(),
      findBySlug: jest.fn<(...args: unknown[]) => Promise<Blog | null>>(),
      findById: jest.fn<(...args: unknown[]) => Promise<Blog | null>>(),
      create: jest.fn<(...args: unknown[]) => Promise<Blog>>(),
      updateById: jest.fn<(...args: unknown[]) => Promise<Blog | null>>(),
      deleteById: jest.fn<(...args: unknown[]) => Promise<Blog | null>>(),
    };
    revalidateService = {
      revalidate: jest.fn<(...args: unknown[]) => Promise<void>>().mockResolvedValue(undefined),
    };

    service = new BlogServiceCtor(
      blogRepository as unknown as BlogRepository,
      revalidateService as unknown as RevalidateService,
    );
  });

  it('escape regex keyword và giới hạn limit <= 100 khi lấy danh sách blog', async () => {
    blogRepository.findPaginatedBlogs.mockResolvedValue({
      items: [sampleBlog],
      total: 1,
      page: 1,
      limit: 100,
      totalPages: 1,
    });

    const result = await service.getAllBlogs({
      keyword: 'iPhone (17).*+',
      limit: 500,
      page: 1,
    });

    const [calledFilter, calledPage, calledLimit] =
      blogRepository.findPaginatedBlogs.mock.calls[0] as [
        Record<string, unknown>,
        number,
        number,
      ];
    expect(calledFilter.status).toBe(BlogStatus.PUBLISHED);
    expect(calledPage).toBe(1);
    expect(calledLimit).toBe(100);
    const orConditions = calledFilter.$or as Array<{ title: RegExp }>;
    expect(orConditions[0].title.source).toBe('iPhone \\(17\\)\\.\\*\\+');
    expect(result.total).toBe(1);
    expect(result.data).toEqual([sampleBlog]);
  });

  it('giữ nguyên lọc status=PUBLISHED và isActive=true khi user thường/khách truyền showAll=true', async () => {
    blogRepository.findPaginatedBlogs.mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 1,
    });

    await service.getAllBlogs({ showAll: 'true' }, null);
    const [guestFilter] = blogRepository.findPaginatedBlogs.mock.calls[0] as [
      Record<string, unknown>,
    ];
    expect(guestFilter.status).toBe(BlogStatus.PUBLISHED);
    expect(guestFilter.isActive).toBe(true);

    await service.getAllBlogs(
      { showAll: 'true' },
      { _id: authorId, role: AccountRole.USER } as Account,
    );
    const [userFilter] = blogRepository.findPaginatedBlogs.mock.calls[1] as [
      Record<string, unknown>,
    ];
    expect(userFilter.status).toBe(BlogStatus.PUBLISHED);
    expect(userFilter.isActive).toBe(true);
  });

  it('bỏ lọc status/isActive khi ADMIN hoặc STAFF truyền showAll=true', async () => {
    blogRepository.findPaginatedBlogs.mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 1,
    });

    await service.getAllBlogs(
      { showAll: 'true' },
      { _id: authorId, role: AccountRole.STAFF } as Account,
    );

    const [calledFilter] = blogRepository.findPaginatedBlogs.mock.calls[0] as [
      Record<string, unknown>,
    ];
    expect(calledFilter.status).toBeUndefined();
    expect(calledFilter.isActive).toBeUndefined();
  });

  it('ném NotFoundException khi không tìm thấy blog theo slug', async () => {
    blogRepository.findPublishedBySlugAndIncrementViews.mockResolvedValue(null);

    await expect(service.getBlogBySlug('khong-ton-tai')).rejects.toThrow(NotFoundException);
  });

  it('tạo blog mới với slugify, SEO meta mặc định và gọi revalidate', async () => {
    blogRepository.findBySlug.mockResolvedValue(null);
    blogRepository.create.mockResolvedValue(sampleBlog);

    const created = await service.createBlog(String(authorId), {
      title: 'Đánh giá iPhone 17 Pro Max',
      content: '<p>Nội dung chi tiết</p>',
      summary: 'Tóm tắt ngắn gọn',
      featuredImage: '/uploads/blogs/iphone.jpg',
    });

    expect(blogRepository.findBySlug).toHaveBeenCalledWith('danh-gia-iphone-17-pro-max');
    expect(blogRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        slug: 'danh-gia-iphone-17-pro-max',
        metaTitle: 'Đánh giá iPhone 17 Pro Max',
        metaDescription: 'Tóm tắt ngắn gọn',
      }),
    );
    expect(revalidateService.revalidate).toHaveBeenCalledWith({
      tags: ['blogs'],
      paths: ['/tin-tuc'],
    });
    expect(created).toEqual(sampleBlog);
  });

  it('ném ConflictException khi tạo blog trùng slug', async () => {
    blogRepository.findBySlug.mockResolvedValue(sampleBlog);

    await expect(
      service.createBlog(String(authorId), {
        title: 'Đánh giá iPhone 17 Pro Max',
        content: 'Content',
        summary: 'Summary',
        featuredImage: '/uploads/blogs/iphone.jpg',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('kiểm tra trùng slug loại trừ chính nó khi cập nhật blog và gọi revalidate', async () => {
    blogRepository.findBySlug.mockResolvedValue(null);
    blogRepository.updateById.mockResolvedValue(sampleBlog);

    await service.updateBlog(String(sampleBlog._id), {
      title: 'Đánh giá iPhone 17 Pro Max Mới',
    });

    expect(blogRepository.findBySlug).toHaveBeenCalledWith(
      'danh-gia-iphone-17-pro-max-moi',
      String(sampleBlog._id),
    );
    expect(revalidateService.revalidate).toHaveBeenCalledWith({
      tags: ['blogs'],
      paths: ['/tin-tuc'],
    });
  });

  it('toggle trạng thái isActive của blog và gọi revalidate', async () => {
    blogRepository.findById.mockResolvedValue(sampleBlog);
    blogRepository.updateById.mockResolvedValue({ ...sampleBlog, isActive: false });

    const toggled = await service.toggleBlogStatus(String(sampleBlog._id));

    expect(blogRepository.updateById).toHaveBeenCalledWith(String(sampleBlog._id), {
      isActive: false,
    });
    expect(toggled.isActive).toBe(false);
    expect(revalidateService.revalidate).toHaveBeenCalledWith({
      tags: ['blogs'],
      paths: ['/tin-tuc'],
    });
  });

  it('xóa blog và gọi revalidate', async () => {
    blogRepository.deleteById.mockResolvedValue(sampleBlog);

    await service.deleteBlog(String(sampleBlog._id));

    expect(revalidateService.revalidate).toHaveBeenCalledWith({
      tags: ['blogs'],
      paths: ['/tin-tuc'],
    });
  });
});
