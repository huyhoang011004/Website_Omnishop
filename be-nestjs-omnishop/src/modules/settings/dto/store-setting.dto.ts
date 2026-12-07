import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsMongoId,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

const SAFE_IMAGE_URL_REGEX = /^(https?:\/\/\S+|\/uploads\/\S+)?$/;

export class UpdateStoreSettingDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  storeName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  tagline?: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(500)
  @Matches(SAFE_IMAGE_URL_REGEX, {
    message: 'logoUrl phải là URL http(s) hoặc đường dẫn /uploads/ hợp lệ',
  })
  logoUrl?: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(500)
  @Matches(SAFE_IMAGE_URL_REGEX, {
    message: 'faviconUrl phải là URL http(s) hoặc đường dẫn /uploads/ hợp lệ',
  })
  faviconUrl?: string;

  @IsOptional()
  @IsString()
  @Matches(/^#[0-9a-fA-F]{6}$/, {
    message: 'Mã màu chủ đạo phải đúng định dạng hex 6 ký tự (VD: #be1e2d)',
  })
  primaryColor?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  hotline?: string;

  @IsOptional()
  @ValidateIf((_obj, value: unknown) => value !== '' && value !== undefined && value !== null)
  @IsEmail({}, { message: 'Email hỗ trợ không hợp lệ' })
  supportEmail?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  seoTitle?: string;

  @IsOptional()
  @IsString()
  @MaxLength(320)
  seoDescription?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  freeShippingThreshold?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  defaultShippingFee?: number;

  @IsOptional()
  @IsBoolean()
  multiBranchEnabled?: boolean;

  @IsOptional()
  @ValidateIf((_obj, value: unknown) => value !== null && value !== '' && value !== undefined)
  @IsMongoId({ message: 'defaultBranchId phải là ObjectId hợp lệ' })
  defaultBranchId?: string | null;

  @IsOptional()
  @IsBoolean()
  enableTradeIn?: boolean;

  @IsOptional()
  @IsBoolean()
  enableStudentVerification?: boolean;

  @IsOptional()
  @IsBoolean()
  enableFlashSale?: boolean;

  @IsOptional()
  @IsBoolean()
  enableChatbot?: boolean;
}
