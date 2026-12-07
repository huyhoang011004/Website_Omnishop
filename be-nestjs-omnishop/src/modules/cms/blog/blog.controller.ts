import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../../../common/guards/current-user.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { OptionalJwtGuard } from '../../../common/guards/optional-jwt.guard';
import { Roles } from '../../../common/guards/roles.decorator';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { ParseObjectIdPipe } from '../../../common/pipes/parse-object-id.pipe';
import { Account, AccountRole } from '../../auth-user/account/schemas/account.schema';
import { BlogService } from './blog.service';
import {
  CreateBlogDto,
  QueryBlogDto,
  QueryRelatedBlogDto,
  UpdateBlogDto,
} from './dto/blog.dto';

@Controller('blogs')
export class BlogController {
  constructor(private readonly blogService: BlogService) {}

  @Get()
  @UseGuards(OptionalJwtGuard)
  async getAllBlogs(
    @Query() query: QueryBlogDto,
    @CurrentUser() currentUser: Account | null,
  ) {
    return this.blogService.getAllBlogs(query, currentUser);
  }

  @Get('slug/:slug')
  async getBlogBySlug(@Param('slug') slug: string) {
    const data = await this.blogService.getBlogBySlug(slug);
    return { success: true, data };
  }

  @Get('related')
  async getRelatedBlogs(@Query() query: QueryRelatedBlogDto) {
    const data = await this.blogService.getRelatedBlogs(query);
    return { success: true, data };
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(AccountRole.ADMIN, AccountRole.STAFF)
  @HttpCode(HttpStatus.CREATED)
  async createBlog(@CurrentUser() user: Account, @Body() dto: CreateBlogDto) {
    const data = await this.blogService.createBlog(String(user._id), dto);
    return { success: true, data };
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(AccountRole.ADMIN, AccountRole.STAFF)
  async updateBlog(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateBlogDto,
  ) {
    const data = await this.blogService.updateBlog(id, dto);
    return { success: true, data };
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(AccountRole.ADMIN, AccountRole.STAFF)
  async toggleBlogStatus(@Param('id', ParseObjectIdPipe) id: string) {
    const data = await this.blogService.toggleBlogStatus(id);
    return {
      success: true,
      message: `Đã ${data.isActive ? 'hiển thị' : 'ẩn'} bài viết thành công`,
      data,
    };
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(AccountRole.ADMIN, AccountRole.STAFF)
  async deleteBlog(@Param('id', ParseObjectIdPipe) id: string) {
    await this.blogService.deleteBlog(id);
    return { success: true, message: 'Đã xóa bài viết thành công' };
  }
}
