import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsDefined,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  Validate,
  ValidateIf,
  ValidateNested,
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import { VoucherDiscountType } from '../schemas/voucher.schema';

@ValidatorConstraint({ name: 'isExpiryAfterStart', async: false })
export class IsExpiryAfterStartConstraint implements ValidatorConstraintInterface {
  validate(expiryDate: unknown, args: ValidationArguments): boolean {
    const obj = args.object as { startDate?: unknown };
    if (!expiryDate || !obj.startDate) {
      return true;
    }
    const expiry = new Date(String(expiryDate)).getTime();
    const start = new Date(String(obj.startDate)).getTime();
    if (Number.isNaN(expiry) || Number.isNaN(start)) {
      return false;
    }
    return expiry > start;
  }

  defaultMessage(): string {
    return 'Ngày hết hạn phải sau ngày bắt đầu sử dụng mã';
  }
}

export class HssvTierDto {
  @Type(() => Number)
  @IsDefined({ message: 'Giá trị đơn tối thiểu không được để trống' })
  @IsNumber()
  @Min(0)
  minOrderValue!: number;

  @Type(() => Number)
  @IsDefined({ message: 'Số tiền giảm không được để trống' })
  @IsNumber()
  @Min(0)
  discountAmount!: number;
}

export class CreateVoucherDto {
  @IsString()
  @IsNotEmpty({ message: 'Mã voucher không được để trống' })
  code!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsEnum(VoucherDiscountType, { message: 'Loại giảm giá không hợp lệ' })
  discountType!: VoucherDiscountType;

  @ValidateIf((o: CreateVoucherDto) => o.discountType !== VoucherDiscountType.HSSV_TIERED)
  @Type(() => Number)
  @IsDefined({ message: 'Giá trị giảm không được để trống' })
  @IsNumber()
  @Min(0)
  discountValue?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maxDiscount?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minOrderAmount?: number;

  @IsOptional()
  @IsBoolean()
  isHSSVOnly?: boolean;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => HssvTierDto)
  hssvTiers?: HssvTierDto[];

  @IsDateString({}, { message: 'Ngày bắt đầu không hợp lệ' })
  startDate!: string;

  @IsDateString({}, { message: 'Ngày hết hạn không hợp lệ' })
  @Validate(IsExpiryAfterStartConstraint)
  expiryDate!: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  usageLimit?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  maxUsagePerUser?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateVoucherDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Mã voucher không được để trống' })
  code?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(VoucherDiscountType, { message: 'Loại giảm giá không hợp lệ' })
  discountType?: VoucherDiscountType;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  discountValue?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maxDiscount?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minOrderAmount?: number;

  @IsOptional()
  @IsBoolean()
  isHSSVOnly?: boolean;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => HssvTierDto)
  hssvTiers?: HssvTierDto[];

  @IsOptional()
  @IsDateString({}, { message: 'Ngày bắt đầu không hợp lệ' })
  startDate?: string;

  @IsOptional()
  @IsDateString({}, { message: 'Ngày hết hạn không hợp lệ' })
  expiryDate?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  usageLimit?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  maxUsagePerUser?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
