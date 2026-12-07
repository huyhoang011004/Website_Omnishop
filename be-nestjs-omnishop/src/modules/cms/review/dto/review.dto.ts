import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

function parseImagesInput({ value }: { value: unknown }): unknown {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) {
      return [];
    }
    try {
      const parsed: unknown = JSON.parse(trimmed);
      return Array.isArray(parsed) ? parsed : value;
    } catch {
      return value;
    }
  }
  return value;
}

export class CreateReviewDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Số sao đánh giá phải là số nguyên' })
  @Min(1, { message: 'Số sao đánh giá tối thiểu là 1' })
  @Max(5, { message: 'Số sao đánh giá tối đa là 5' })
  rating?: number;

  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập nội dung đánh giá' })
  content!: string;

  @IsOptional()
  @IsMongoId({ message: 'parentId không hợp lệ' })
  parentId?: string;

  @IsOptional()
  @IsMongoId({ message: 'orderId không hợp lệ' })
  orderId?: string;

  @IsOptional()
  @Transform(parseImagesInput)
  @IsArray()
  @IsString({ each: true })
  images?: string[];
}

export class QueryProductReviewsDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number;
}
