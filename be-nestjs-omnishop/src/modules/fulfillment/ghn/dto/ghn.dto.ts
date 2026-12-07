import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';

export class CalculateShippingFeeDto {
  @Type(() => Number)
  @IsInt({ message: 'fromDistrictId phải là số nguyên' })
  @Min(1, { message: 'Thiếu thông tin: fromDistrictId' })
  fromDistrictId!: number;

  @Type(() => Number)
  @IsInt({ message: 'toDistrictId phải là số nguyên' })
  @Min(1, { message: 'Thiếu thông tin: toDistrictId' })
  toDistrictId!: number;

  @IsString()
  @IsNotEmpty({ message: 'Thiếu thông tin: toWardCode' })
  toWardCode!: string;

  @IsOptional()
  @IsString()
  toDistrictName?: string;

  @IsOptional()
  @IsString()
  toWardName?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  weight?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  serviceType?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  insuredValue?: number;
}

export class GetDistrictsDto {
  @Type(() => Number)
  @IsInt({ message: 'provinceId phải là số nguyên' })
  @Min(1, { message: 'Thiếu provinceId' })
  provinceId!: number;
}

export class GetWardsDto {
  @Type(() => Number)
  @IsInt({ message: 'districtId phải là số nguyên' })
  @Min(1, { message: 'Thiếu districtId' })
  districtId!: number;
}

export class GetOrderInfoParamsDto {
  @IsString()
  @IsNotEmpty({ message: 'Thiếu mã vận đơn' })
  orderCode!: string;
}
