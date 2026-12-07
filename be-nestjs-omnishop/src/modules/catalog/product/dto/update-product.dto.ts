import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsMongoId,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { ProductCondition } from '../schemas/product.schema';
import {
  ImageStateInputDto,
  parseJsonArrayToInstances,
  ProductSpecInputDto,
  ProductVariantInputDto,
} from './create-product.dto';

function parseJsonIfNeeded<T>(value: unknown): T {
  if (typeof value === 'string') {
    try {
      return JSON.parse(value) as T;
    } catch {
      return value as T;
    }
  }
  return value as T;
}

export class UpdateProductDto {
  @IsOptional()
  @IsString()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  name?: string;

  @IsOptional()
  @IsMongoId()
  category?: string;

  @IsOptional()
  @IsString()
  brand?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(ProductCondition)
  condition?: ProductCondition;

  @IsOptional()
  @IsString()
  warrantyPeriod?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  discountDMember?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  tradeInBonus?: number;

  @IsOptional()
  @IsString()
  video?: string | null;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) => value === 'true' || value === true)
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) => value === 'true' || value === true)
  @IsBoolean()
  isUsed?: boolean;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    parseJsonArrayToInstances(value, ProductVariantInputDto),
  )
  @IsArray()
  @ValidateNested({ each: true })
  variants?: ProductVariantInputDto[];

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    parseJsonArrayToInstances(value, ProductSpecInputDto),
  )
  @IsArray()
  @ValidateNested({ each: true })
  specs?: ProductSpecInputDto[];

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    parseJsonArrayToInstances(value, ImageStateInputDto),
  )
  @IsArray()
  @ValidateNested({ each: true })
  imagesState?: ImageStateInputDto[];

  @IsOptional()
  @Transform(({ value }: { value: unknown }) => parseJsonIfNeeded(value))
  @IsArray()
  @IsString({ each: true })
  deletedImages?: string[];
}

export class UpdateProductImageDto {
  @IsOptional()
  @IsString()
  alt?: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) => value === 'true' || value === true)
  @IsBoolean()
  isThumbnail?: boolean;
}

export class ReorderProductImageItemDto {
  @IsMongoId()
  imageId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  order!: number;
}
