import { plainToInstance, Transform } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  ValidateNested,
} from 'class-validator';
import { parseAddressString } from '../../../../common/utils/address.util';

export const VN_PHONE_REGEX = /^(0|\+84)(3|5|7|8|9)[0-9]{8}$/;

export class AddressItemDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập tỉnh/thành phố' })
  province!: string;

  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập quận/huyện' })
  district!: string;

  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập phường/xã' })
  ward!: string;

  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập địa chỉ cụ thể' })
  streetAddress!: string;

  @IsBoolean()
  @IsOptional()
  isDefault?: boolean;
}

export function transformAddressInput({ value }: { value: unknown }): unknown {
  if (typeof value === 'string') {
    return plainToInstance(AddressItemDto, parseAddressString(value));
  }
  if (Array.isArray(value)) {
    return plainToInstance(AddressItemDto, value);
  }
  return value;
}

export class UpdateProfileDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @Matches(VN_PHONE_REGEX, { message: 'Số điện thoại Việt Nam không hợp lệ' })
  @IsOptional()
  phone?: string;

  @IsOptional()
  @Transform(transformAddressInput)
  @IsArray({ message: 'Địa chỉ phải là danh sách hợp lệ' })
  @ValidateNested({ each: true })
  address?: AddressItemDto[];

  @IsString()
  @IsOptional()
  addressText?: string;

  @IsString()
  @IsOptional()
  avatar?: string;
}
