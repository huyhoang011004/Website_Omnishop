import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { AccountRole } from '../schemas/account.schema';
import { AddressItemDto, transformAddressInput, VN_PHONE_REGEX } from './update-profile.dto';

export class AdminGetUsersQueryDto {
  @IsEnum(['all', 'active', 'deleted'])
  @IsOptional()
  status?: 'all' | 'active' | 'deleted' = 'all';

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page?: number = 1;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  limit?: number = 10;

  @IsString()
  @IsOptional()
  search?: string;
}

export class AdminCreateAccountDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập tên' })
  name!: string;

  @IsEmail({}, { message: 'Email không hợp lệ' })
  email!: string;

  @IsString()
  @MinLength(6, { message: 'Mật khẩu phải có ít nhất 6 ký tự' })
  password!: string;

  @IsString()
  @Matches(VN_PHONE_REGEX, { message: 'Số điện thoại Việt Nam không hợp lệ' })
  phone!: string;

  @IsEnum(AccountRole, { message: 'Vai trò không hợp lệ' })
  role!: AccountRole;
}

export class AdminUpdateAccountDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @Matches(VN_PHONE_REGEX, { message: 'Số điện thoại Việt Nam không hợp lệ' })
  @IsOptional()
  phone?: string;

  @IsEmail({}, { message: 'Email không hợp lệ' })
  @IsOptional()
  email?: string;

  @IsOptional()
  @Transform(transformAddressInput)
  @IsArray({ message: 'Địa chỉ phải là danh sách hợp lệ' })
  @ValidateNested({ each: true })
  address?: AddressItemDto[];

  @IsEnum(AccountRole, { message: 'Vai trò không hợp lệ' })
  @IsOptional()
  role?: AccountRole;

  @IsBoolean()
  @IsOptional()
  isDeleted?: boolean;
}
