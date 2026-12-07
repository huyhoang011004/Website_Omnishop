import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { RevalidateService } from '../../../common/services/revalidate.service';
import { slugify } from '../../../common/utils/slugify.util';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { CategoryRepository } from './repositories/category.repository';
import { Category } from './schemas/category.schema';

export interface CategoryTreeNode {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  image?: string;
  iconName?: string;
  brands: string[];
  variantAttributes: string[];
  specTemplates: string[];
  displayOrder: number;
  children: CategoryTreeNode[];
}

@Injectable()
export class CategoryService {
  constructor(
    private readonly categoryRepository: CategoryRepository,
    private readonly revalidateService: RevalidateService,
  ) {}

  private buildCategoryTree(
    categories: Category[],
    parentId: string | null = null,
  ): CategoryTreeNode[] {
    const filtered =
      parentId === null
        ? categories.filter((cat) => cat.parentCategory == null)
        : categories.filter((cat) => {
            if (!cat.parentCategory) {
              return false;
            }
            const rawParent =
              typeof cat.parentCategory === 'object' && '_id' in cat.parentCategory
                ? cat.parentCategory._id
                : cat.parentCategory;
            return String(rawParent) === parentId;
          });

    return filtered.map((cat) => ({
      _id: cat._id,
      name: cat.name,
      slug: cat.slug,
      image: cat.image,
      iconName: cat.iconName,
      brands: cat.brands ?? [],
      variantAttributes: cat.variantAttributes ?? [],
      specTemplates: cat.specTemplates ?? [],
      displayOrder: cat.displayOrder,
      children: this.buildCategoryTree(categories, String(cat._id)),
    }));
  }

  private async resolveAncestors(parentCategory?: string | null): Promise<Types.ObjectId[]> {
    if (!parentCategory) {
      return [];
    }
    const parent = await this.categoryRepository.findById(parentCategory);
    if (!parent) {
      throw new NotFoundException('Danh mục cha không tồn tại');
    }
    return [...(parent.ancestors ?? []), new Types.ObjectId(String(parent._id))];
  }

  private async updateChildrenAncestors(
    parentId: Types.ObjectId,
    parentAncestors: Types.ObjectId[],
  ): Promise<void> {
    const children = await this.categoryRepository.findChildren(parentId);
    for (const child of children) {
      const nextAncestors = [...parentAncestors, parentId];
      await this.categoryRepository.updateById(child._id, {
        $set: { ancestors: nextAncestors },
      });
      await this.updateChildrenAncestors(child._id, nextAncestors);
    }
  }

  async getCategoryTree(): Promise<CategoryTreeNode[]> {
    const categories = await this.categoryRepository.findAllSorted();
    return this.buildCategoryTree(categories);
  }

  async getAllFlat(): Promise<Category[]> {
    return this.categoryRepository.findAllSorted();
  }

  async getBySlug(slug: string): Promise<Category> {
    const category = await this.categoryRepository.findBySlugPopulated(slug);
    if (!category) {
      throw new NotFoundException('Danh mục không tồn tại');
    }
    return category;
  }

  async getById(id: string): Promise<Category> {
    const category = await this.categoryRepository.findByIdPopulated(id);
    if (!category) {
      throw new NotFoundException('Danh mục không tồn tại');
    }
    return category;
  }

  async getUsedCategories(): Promise<Category[]> {
    const parent = await this.categoryRepository.findBySlug('may-cu-gia-re');
    if (!parent) {
      throw new NotFoundException('Chưa có danh mục máy cũ');
    }
    return this.categoryRepository.findChildren(parent._id);
  }

  async create(dto: CreateCategoryDto): Promise<Category> {
    const ancestors = await this.resolveAncestors(dto.parentCategory);
    const created = await this.categoryRepository.create({
      ...dto,
      slug: slugify(dto.name),
      parentCategory: dto.parentCategory ? new Types.ObjectId(dto.parentCategory) : null,
      ancestors,
    });
    void this.revalidateService.revalidate({ tags: ['categories'], paths: ['/'] });
    return created;
  }

  async update(id: string, dto: UpdateCategoryDto): Promise<Category> {
    const existing = await this.categoryRepository.findById(id);
    if (!existing) {
      throw new NotFoundException('Không tìm thấy danh mục để cập nhật');
    }

    if (dto.parentCategory && dto.parentCategory === id) {
      throw new BadRequestException('Danh mục không thể là cha của chính nó');
    }

    const hasParentField = dto.parentCategory !== undefined;
    const currentParentStr = existing.parentCategory ? String(existing.parentCategory) : '';
    const nextParentStr = dto.parentCategory ?? '';
    const parentChanged = hasParentField && nextParentStr !== currentParentStr;

    const ancestors = parentChanged
      ? await this.resolveAncestors(dto.parentCategory)
      : (existing.ancestors ?? []);

    if (parentChanged && ancestors.some((ancestorId) => String(ancestorId) === id)) {
      throw new BadRequestException('Không thể chọn danh mục con/cháu làm danh mục cha');
    }

    const updatePayload: Partial<Category> = {
      ...(dto.name !== undefined ? { name: dto.name, slug: slugify(dto.name) } : {}),
      ...(dto.description !== undefined ? { description: dto.description } : {}),
      ...(dto.image !== undefined ? { image: dto.image } : {}),
      ...(dto.brands !== undefined ? { brands: dto.brands } : {}),
      ...(dto.variantAttributes !== undefined
        ? { variantAttributes: dto.variantAttributes }
        : {}),
      ...(dto.specTemplates !== undefined ? { specTemplates: dto.specTemplates } : {}),
      ...(dto.iconName !== undefined ? { iconName: dto.iconName } : {}),
      ...(dto.seoTitle !== undefined ? { seoTitle: dto.seoTitle } : {}),
      ...(dto.seoContent !== undefined ? { seoContent: dto.seoContent } : {}),
      ...(dto.faqs !== undefined ? { faqs: dto.faqs } : {}),
      ...(dto.displayOrder !== undefined ? { displayOrder: dto.displayOrder } : {}),
      ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      ...(hasParentField
        ? {
            parentCategory: dto.parentCategory ? new Types.ObjectId(dto.parentCategory) : null,
            ancestors,
          }
        : {}),
    };

    const updated = await this.categoryRepository.updateById(id, { $set: updatePayload });
    if (!updated) {
      throw new NotFoundException('Không tìm thấy danh mục để cập nhật');
    }

    if (parentChanged) {
      await this.updateChildrenAncestors(updated._id, ancestors);
    }

    void this.revalidateService.revalidate({ tags: ['categories'], paths: ['/'] });
    return updated;
  }

  async delete(id: string): Promise<{ message: string }> {
    const existing = await this.categoryRepository.findById(id);
    if (!existing) {
      throw new NotFoundException('Danh mục không tồn tại');
    }

    const hasChild = await this.categoryRepository.hasChildren(id);
    if (hasChild) {
      throw new BadRequestException('Không thể xóa danh mục này vì vẫn còn danh mục con.');
    }

    await this.categoryRepository.deleteById(id);
    void this.revalidateService.revalidate({ tags: ['categories'], paths: ['/'] });
    return { message: 'Đã xóa danh mục thành công' };
  }
}
