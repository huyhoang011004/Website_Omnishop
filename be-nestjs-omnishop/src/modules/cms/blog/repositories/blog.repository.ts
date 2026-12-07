import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { BaseRepository, PaginatedResult } from '../../../../common/repositories/base.repository';
import { Blog, BlogStatus } from '../schemas/blog.schema';

@Injectable()
export class BlogRepository extends BaseRepository<Blog> {
  constructor(@InjectModel(Blog.name) blogModel: Model<Blog>) {
    super(blogModel);
  }

  async findPaginatedBlogs(
    filter: Record<string, unknown>,
    page: number,
    limit: number,
  ): Promise<PaginatedResult<Blog>> {
    return this.paginate({
      filter,
      page,
      limit,
      sort: { createdAt: -1 },
      populate: { path: 'author', select: 'name' },
    });
  }

  async findPublishedBySlugAndIncrementViews(slug: string): Promise<Blog | null> {
    return (await this.model
      .findOneAndUpdate(
        { slug, status: BlogStatus.PUBLISHED, isActive: true },
        { $inc: { views: 1 } },
        { new: true },
      )
      .populate('relatedProducts')
      .populate('author', 'name')
      .lean()
      .exec()) as Blog | null;
  }

  async findBySlug(slug: string, excludeId?: string): Promise<Blog | null> {
    const filter: Record<string, unknown> = { slug };
    if (excludeId && Types.ObjectId.isValid(excludeId)) {
      filter._id = { $ne: new Types.ObjectId(excludeId) };
    }
    return this.findOne(filter);
  }

  async findRelatedPublished(filter: Record<string, unknown>, limit = 4): Promise<Blog[]> {
    return this.findMany(filter, {
      sort: { createdAt: -1 },
      limit,
    });
  }
}
