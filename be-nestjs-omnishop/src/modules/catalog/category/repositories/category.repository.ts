import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { BaseRepository } from '../../../../common/repositories/base.repository';
import { Category } from '../schemas/category.schema';

@Injectable()
export class CategoryRepository extends BaseRepository<Category> {
  constructor(
    @InjectModel(Category.name)
    private readonly categoryModel: Model<Category>,
  ) {
    super(categoryModel);
  }

  async findAllSorted(): Promise<Category[]> {
    return (await this.categoryModel
      .find()
      .sort({ displayOrder: 1 })
      .lean()
      .exec()) as Category[];
  }

  async findBySlugPopulated(slug: string): Promise<Category | null> {
    return (await this.categoryModel
      .findOne({ slug })
      .populate('parentCategory')
      .lean()
      .exec()) as Category | null;
  }

  async findByIdPopulated(id: string | Types.ObjectId): Promise<Category | null> {
    return (await this.categoryModel
      .findById(id)
      .populate('parentCategory')
      .lean()
      .exec()) as Category | null;
  }

  async findBySlug(slug: string): Promise<Category | null> {
    return this.findOne({ slug });
  }

  async findChildren(parentId: string | Types.ObjectId): Promise<Category[]> {
    return this.findMany({ parentCategory: new Types.ObjectId(String(parentId)) }, {
      sort: { displayOrder: 1 },
    });
  }

  async hasChildren(parentId: string | Types.ObjectId): Promise<boolean> {
    const child = await this.categoryModel
      .findOne({ parentCategory: new Types.ObjectId(String(parentId)) })
      .select('_id')
      .lean()
      .exec();
    return Boolean(child);
  }
}
