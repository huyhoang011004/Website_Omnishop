import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';
import { BannerPosition } from '../schemas/banner.schema';

export class CreateBannerDto {
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập tiêu đề banner' })
  title!: string;

  @IsString()
  @IsNotEmpty({ message: 'Vui lòng cung cấp đường dẫn ảnh banner' })
  imageUrl!: string;

  @IsOptional()
  @IsString()
  link?: string;

  @IsEnum(BannerPosition, { message: 'Vị trí banner không hợp lệ' })
  position!: BannerPosition;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  order?: number;
}

export class UpdateBannerDto {
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Tiêu đề banner không được để trống' })
  title?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Đường dẫn ảnh banner không được để trống' })
  imageUrl?: string;

  @IsOptional()
  @IsString()
  link?: string;

  @IsOptional()
  @IsEnum(BannerPosition, { message: 'Vị trí banner không hợp lệ' })
  position?: BannerPosition;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  order?: number;
}

export class QueryBannerDto {
  @IsOptional()
  @IsIn(['true', 'false'])
  isActive?: 'true' | 'false';

  @IsOptional()
  @IsEnum(BannerPosition, { message: 'Vị trí banner không hợp lệ' })
  position?: BannerPosition;
}
