import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

export class BranchLocationDto {
  @IsOptional()
  @IsIn(['Point'])
  type?: 'Point';

  @IsOptional()
  @IsArray()
  @IsNumber({}, { each: true })
  coordinates?: number[];
}

export class CreateBranchDto {
  @IsString()
  @IsNotEmpty({ message: 'Tên chi nhánh là bắt buộc' })
  name!: string;

  @IsString()
  @IsNotEmpty({ message: 'Địa chỉ chi nhánh là bắt buộc' })
  address!: string;

  @IsString()
  @IsNotEmpty({ message: 'Số điện thoại chi nhánh là bắt buộc' })
  phone!: string;

  @IsOptional()
  @IsString()
  managerName?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  ghnDistrictId?: number;

  @IsOptional()
  @IsString()
  ghnWardCode?: string;

  @IsOptional()
  @IsString()
  ghnFromName?: string;

  @IsOptional()
  @IsString()
  ghnFromPhone?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => BranchLocationDto)
  location?: BranchLocationDto;
}

export class UpdateBranchDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Tên chi nhánh không được để trống' })
  name?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Địa chỉ chi nhánh không được để trống' })
  address?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Số điện thoại chi nhánh không được để trống' })
  phone?: string;

  @IsOptional()
  @IsString()
  managerName?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  ghnDistrictId?: number;

  @IsOptional()
  @IsString()
  ghnWardCode?: string;

  @IsOptional()
  @IsString()
  ghnFromName?: string;

  @IsOptional()
  @IsString()
  ghnFromPhone?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => BranchLocationDto)
  location?: BranchLocationDto;
}

export class GetBranchesQueryDto {
  @IsOptional()
  @IsString()
  all?: string;
}
