import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { BlogCategory, BlogStatus } from '../schemas/blog.schema';

export class CreateBlogDto {
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập tiêu đề bài viết' })
  title!: string;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập nội dung bài viết' })
  content!: string;

  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập mô tả ngắn' })
  @MaxLength(300, { message: 'Mô tả ngắn tối đa 300 ký tự' })
  summary!: string;

  @IsOptional()
  @IsEnum(BlogCategory, { message: 'Danh mục bài viết không hợp lệ' })
  category?: BlogCategory;

  @IsString()
  @IsNotEmpty({ message: 'Vui lòng cung cấp ảnh đại diện bài viết' })
  featuredImage!: string;

  @IsOptional()
  @IsArray()
  @IsMongoId({ each: true, message: 'ID sản phẩm liên quan không hợp lệ' })
  relatedProducts?: string[];

  @IsOptional()
  @IsEnum(BlogStatus, { message: 'Trạng thái bài viết không hợp lệ' })
  status?: BlogStatus;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(160)
  metaTitle?: string;

  @IsOptional()
  @IsString()
  @MaxLength(320)
  metaDescription?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateBlogDto {
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Tiêu đề bài viết không được để trống' })
  title?: string;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Nội dung bài viết không được để trống' })
  content?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Mô tả ngắn không được để trống' })
  @MaxLength(300, { message: 'Mô tả ngắn tối đa 300 ký tự' })
  summary?: string;

  @IsOptional()
  @IsEnum(BlogCategory, { message: 'Danh mục bài viết không hợp lệ' })
  category?: BlogCategory;

  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Ảnh đại diện không được để trống' })
  featuredImage?: string;

  @IsOptional()
  @IsArray()
  @IsMongoId({ each: true, message: 'ID sản phẩm liên quan không hợp lệ' })
  relatedProducts?: string[];

  @IsOptional()
  @IsEnum(BlogStatus, { message: 'Trạng thái bài viết không hợp lệ' })
  status?: BlogStatus;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(160)
  metaTitle?: string;

  @IsOptional()
  @IsString()
  @MaxLength(320)
  metaDescription?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class QueryBlogDto {
  @IsOptional()
  @IsEnum(BlogCategory, { message: 'Danh mục bài viết không hợp lệ' })
  category?: BlogCategory;

  @IsOptional()
  @IsString()
  tag?: string;

  @IsOptional()
  @IsString()
  keyword?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 10;

  @IsOptional()
  @IsIn(['true', 'false'])
  showAll?: 'true' | 'false';

  @IsOptional()
  @IsMongoId({ message: 'ID sản phẩm liên quan không hợp lệ' })
  related?: string;
}

export class QueryRelatedBlogDto {
  @IsOptional()
  @IsEnum(BlogCategory, { message: 'Danh mục bài viết không hợp lệ' })
  category?: BlogCategory;

  @IsOptional()
  @IsMongoId({ message: 'ID bài viết hiện tại không hợp lệ' })
  currentId?: string;
}
