import { plainToInstance, Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Min,
  Validate,
  ValidateNested,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import { ProductCondition } from '../schemas/product.schema';

@ValidatorConstraint({ name: 'isFlatStringRecord', async: false })
export class IsFlatStringRecordConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    if (value === undefined || value === null) return true;
    if (typeof value !== 'object' || Array.isArray(value)) return false;
    return Object.values(value as Record<string, unknown>).every((v) => typeof v === 'string');
  }

  defaultMessage(): string {
    return 'attributes phải là object phẳng gồm các giá trị chuỗi';
  }
}

export class VariantInventoryInputDto {
  @IsMongoId()
  branch!: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  stock!: number;
}

export class ProductSpecInputDto {
  @IsString()
  @IsNotEmpty()
  label!: string;

  @IsString()
  @IsNotEmpty()
  value!: string;
}

export class ProductVariantInputDto {
  @IsOptional()
  @IsString()
  variantImage?: string | null;

  @IsOptional()
  @IsString()
  color?: string;

  @IsOptional()
  @IsString()
  ram?: string;

  @IsOptional()
  @IsString()
  rom?: string;

  @IsOptional()
  @IsObject()
  @Validate(IsFlatStringRecordConstraint)
  attributes?: Record<string, string>;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  price!: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  salePrice?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  importPrice?: number;

  @IsString()
  @IsNotEmpty()
  sku!: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => VariantInventoryInputDto)
  inventory?: VariantInventoryInputDto[];
}

export interface ImageStateInput {
  type: 'url' | 'file';
  url?: string;
  fileIndex?: number;
}

export class ImageStateInputDto implements ImageStateInput {
  @IsIn(['url', 'file'])
  type!: 'url' | 'file';

  @IsOptional()
  @IsString()
  url?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  fileIndex?: number;
}

export function parseJsonArrayToInstances<T>(
  value: unknown,
  cls: new () => T,
): unknown {
  let parsed = value;
  if (typeof value === 'string') {
    try {
      parsed = JSON.parse(value);
    } catch {
      return value;
    }
  }
  if (!Array.isArray(parsed)) {
    return parsed;
  }
  return parsed.map((item) =>
    typeof item === 'object' && item !== null ? plainToInstance(cls, item) : item,
  );
}

export class CreateProductDto {
  @IsString()
  @IsNotEmpty({ message: 'Tên sản phẩm không được để trống' })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  name!: string;

  @IsMongoId({ message: 'category không hợp lệ' })
  category!: string;

  @IsString()
  @IsNotEmpty()
  brand!: string;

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

  @Transform(({ value }: { value: unknown }) =>
    parseJsonArrayToInstances(value, ProductVariantInputDto),
  )
  @IsArray()
  @ValidateNested({ each: true })
  variants!: ProductVariantInputDto[];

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
}
