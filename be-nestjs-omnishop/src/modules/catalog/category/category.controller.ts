import { Controller, Get, Param } from '@nestjs/common';
import { ParseObjectIdPipe } from '../../../common/pipes/parse-object-id.pipe';
import { CategoryService } from './category.service';

@Controller('categories')
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  @Get('all')
  async getAllForAdmin() {
    return this.categoryService.getAllFlat();
  }

  @Get('used-special')
  async getUsedCategories() {
    return this.categoryService.getUsedCategories();
  }

  @Get('slug/:slug')
  async getBySlug(@Param('slug') slug: string) {
    return this.categoryService.getBySlug(slug);
  }

  @Get()
  async getCategoryTree() {
    return this.categoryService.getCategoryTree();
  }

  @Get(':id')
  async getById(@Param('id', ParseObjectIdPipe) id: string) {
    return this.categoryService.getById(id);
  }
}
