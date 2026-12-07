import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsDateString,
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class FlashSaleProductDto {
  @IsMongoId()
  product!: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  flashSalePrice!: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  flashSaleStock!: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  soldCount?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  userLimit?: number;
}

export class CreateFlashSaleDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập tên chương trình Flash Sale' })
  name!: string;

  @IsDateString()
  startDate!: string;

  @IsDateString()
  endDate!: string;

  @IsArray()
  @ArrayNotEmpty()
  @Type(() => Number)
  @IsInt({ each: true })
  @Min(0, { each: true })
  @Max(23, { each: true })
  timeSlots!: number[];

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  duration?: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FlashSaleProductDto)
  products?: FlashSaleProductDto[];

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateFlashSaleDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsArray()
  @Type(() => Number)
  @IsInt({ each: true })
  @Min(0, { each: true })
  @Max(23, { each: true })
  timeSlots?: number[];

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  duration?: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FlashSaleProductDto)
  products?: FlashSaleProductDto[];

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class QueryFlashSaleDto {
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
}
