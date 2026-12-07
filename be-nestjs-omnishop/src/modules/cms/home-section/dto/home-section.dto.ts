import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

export class CreateHomeSectionDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập tiêu đề block trang chủ' })
  @MaxLength(120)
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  subtitle?: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (value === '' ? null : value))
  @ValidateIf((_obj, value: unknown) => value !== null && value !== undefined)
  @IsMongoId({ message: 'category không hợp lệ' })
  category?: string | null;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  brandFilter?: string[];

  @IsOptional()
  @IsString()
  @Matches(/^#[0-9a-fA-F]{6}$/, {
    message: 'themeColor phải đúng định dạng hex 6 ký tự (VD: #be1e2d)',
  })
  themeColor?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  order?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateHomeSectionDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  subtitle?: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (value === '' ? null : value))
  @ValidateIf((_obj, value: unknown) => value !== null && value !== undefined)
  @IsMongoId({ message: 'category không hợp lệ' })
  category?: string | null;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  brandFilter?: string[];

  @IsOptional()
  @IsString()
  @Matches(/^#[0-9a-fA-F]{6}$/, {
    message: 'themeColor phải đúng định dạng hex 6 ký tự (VD: #be1e2d)',
  })
  themeColor?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  order?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ReorderHomeSectionItemDto {
  @IsMongoId()
  id!: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  order!: number;
}

export class ReorderHomeSectionsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ReorderHomeSectionItemDto)
  items!: ReorderHomeSectionItemDto[];
}
