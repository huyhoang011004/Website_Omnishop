import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';
import { MAX_PAGINATION_LIMIT } from '../../../common/repositories/base.repository';
import { RevalidateService } from '../../../common/services/revalidate.service';
import { escapeRegex } from '../../../common/utils/regex.util';
import { slugify } from '../../../common/utils/slugify.util';
import { Account, AccountRole } from '../../auth-user/account/schemas/account.schema';
import {
  CreateBlogDto,
  QueryBlogDto,
  QueryRelatedBlogDto,
  UpdateBlogDto,
} from './dto/blog.dto';
import { BlogRepository } from './repositories/blog.repository';
import { Blog, BlogCategory, BlogStatus } from './schemas/blog.schema';

export interface BlogListResponse {
  success: true;
  total: number;
  currentPage: number;
  pages: number;
  data: Blog[];
}

@Injectable()
export class BlogService {
  constructor(
    private readonly blogRepository: BlogRepository,
    private readonly revalidateService: RevalidateService,
  ) {}

  async getAllBlogs(
    query: QueryBlogDto,
    currentUser?: Account | null,
  ): Promise<BlogListResponse> {
    const isPrivileged =
      currentUser?.role === AccountRole.ADMIN || currentUser?.role === AccountRole.STAFF;
    const filter: Record<string, unknown> = {};
    if (!(query.showAll === 'true' && isPrivileged)) {
      filter.status = BlogStatus.PUBLISHED;
      filter.isActive = true;
    }

    if (query.category) {
      filter.category = query.category;
    }
    if (query.tag) {
      filter.tags = { $in: [query.tag] };
    }
    if (query.related) {
      filter.relatedProducts = query.related;
    }
    if (query.keyword && query.keyword.trim()) {
      const safeRegex = new RegExp(escapeRegex(query.keyword.trim()), 'i');
      filter.$or = [{ title: safeRegex }, { summary: safeRegex }];
    }

    const page = Math.max(1, Math.floor(query.page ?? 1));
    const limit = Math.min(MAX_PAGINATION_LIMIT, Math.max(1, Math.floor(query.limit ?? 10)));
    const result = await this.blogRepository.findPaginatedBlogs(filter, page, limit);

    return {
      success: true,
      total: result.total,
      currentPage: result.page,
      pages: result.total === 0 ? 0 : Math.ceil(result.total / result.limit),
      data: result.items,
    };
  }

  async getBlogBySlug(slug: string): Promise<Blog> {
    const blog = await this.blogRepository.findPublishedBySlugAndIncrementViews(slug);
    if (!blog) {
      throw new NotFoundException('Bài viết không tồn tại hoặc chưa được xuất bản');
    }
    return blog;
  }

  async getRelatedBlogs(query: QueryRelatedBlogDto): Promise<Blog[]> {
    const filter: Record<string, unknown> = {
      status: BlogStatus.PUBLISHED,
      isActive: true,
    };
    if (query.category) {
      filter.category = query.category;
    }
    if (query.currentId) {
      filter._id = { $ne: query.currentId };
    }
    return this.blogRepository.findRelatedPublished(filter, 4);
  }

  async createBlog(authorId: string, dto: CreateBlogDto): Promise<Blog> {
    const slugSource = dto.slug?.trim() || dto.title;
    const slug = slugify(slugSource);
    if (!slug) {
      throw new BadRequestException('Tiêu đề không thể tạo slug hợp lệ');
    }

    const existing = await this.blogRepository.findBySlug(slug);
    if (existing) {
      throw new ConflictException('Slug bài viết đã tồn tại');
    }

    const created = await this.blogRepository.create({
      title: dto.title,
      slug,
      content: dto.content,
      summary: dto.summary,
      author: new Types.ObjectId(authorId),
      category: dto.category ?? BlogCategory.TECH,
      featuredImage: dto.featuredImage,
      relatedProducts: (dto.relatedProducts ?? []).map((pid) => new Types.ObjectId(pid)),
      status: dto.status ?? BlogStatus.DRAFT,
      tags: dto.tags ?? [],
      metaTitle: dto.metaTitle ?? dto.title,
      metaDescription: dto.metaDescription ?? dto.summary,
      isActive: dto.isActive ?? true,
    });

    void this.revalidateService.revalidate({ tags: ['blogs'], paths: ['/tin-tuc'] });
    return created;
  }

  async updateBlog(id: string, dto: UpdateBlogDto): Promise<Blog> {
    const updatePayload: Partial<Blog> = {};
    if (dto.title !== undefined) updatePayload.title = dto.title;
    if (dto.content !== undefined) updatePayload.content = dto.content;
    if (dto.summary !== undefined) updatePayload.summary = dto.summary;
    if (dto.category !== undefined) updatePayload.category = dto.category;
    if (dto.featuredImage !== undefined) updatePayload.featuredImage = dto.featuredImage;
    if (dto.relatedProducts !== undefined) {
      updatePayload.relatedProducts = dto.relatedProducts.map((pid) => new Types.ObjectId(pid));
    }
    if (dto.status !== undefined) updatePayload.status = dto.status;
    if (dto.tags !== undefined) updatePayload.tags = dto.tags;
    if (dto.metaTitle !== undefined) updatePayload.metaTitle = dto.metaTitle;
    if (dto.metaDescription !== undefined) updatePayload.metaDescription = dto.metaDescription;
    if (dto.isActive !== undefined) updatePayload.isActive = dto.isActive;

    const slugInput = dto.slug?.trim() ?? dto.title;
    if (slugInput !== undefined) {
      const nextSlug = slugify(slugInput);
      if (!nextSlug) {
        throw new BadRequestException('Tiêu đề không thể tạo slug hợp lệ');
      }
      const existing = await this.blogRepository.findBySlug(nextSlug, id);
      if (existing) {
        throw new ConflictException('Slug bài viết đã tồn tại');
      }
      updatePayload.slug = nextSlug;
    }

    const updated = await this.blogRepository.updateById(id, updatePayload);
    if (!updated) {
      throw new NotFoundException('Không tìm thấy bài viết');
    }

    void this.revalidateService.revalidate({ tags: ['blogs'], paths: ['/tin-tuc'] });
    return updated;
  }

  async toggleBlogStatus(id: string): Promise<Blog> {
    const blog = await this.blogRepository.findById(id);
    if (!blog) {
      throw new NotFoundException('Bài viết không tồn tại');
    }

    const updated = await this.blogRepository.updateById(id, { isActive: !blog.isActive });
    if (!updated) {
      throw new NotFoundException('Bài viết không tồn tại');
    }

    void this.revalidateService.revalidate({ tags: ['blogs'], paths: ['/tin-tuc'] });
    return updated;
  }

  async deleteBlog(id: string): Promise<void> {
    const deleted = await this.blogRepository.deleteById(id);
    if (!deleted) {
      throw new NotFoundException('Bài viết không tồn tại');
    }
    void this.revalidateService.revalidate({ tags: ['blogs'], paths: ['/tin-tuc'] });
  }
}
