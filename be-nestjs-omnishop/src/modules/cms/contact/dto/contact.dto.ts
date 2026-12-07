import { Transform, Type } from 'class-transformer';
import {
  IsEmail,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { ContactStatus, ContactSubject } from '../schemas/contact.schema';

const trimValue = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class SubmitContactDto {
  @Transform(trimValue)
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng điền đầy đủ các thông tin bắt buộc' })
  fullName!: string;

  @Transform(trimValue)
  @IsEmail({}, { message: 'Email không hợp lệ' })
  @IsNotEmpty({ message: 'Vui lòng điền đầy đủ các thông tin bắt buộc' })
  email!: string;

  @Transform(trimValue)
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng điền đầy đủ các thông tin bắt buộc' })
  phone!: string;

  @IsOptional()
  @IsEnum(ContactSubject, { message: 'Chủ đề liên hệ không hợp lệ' })
  subject?: ContactSubject;

  @Transform(trimValue)
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng điền đầy đủ các thông tin bắt buộc' })
  message!: string;
}

export class QueryContactsDto {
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

  @IsOptional()
  @IsEnum(ContactStatus, { message: 'Trạng thái không hợp lệ' })
  status?: ContactStatus;

  @IsOptional()
  @IsEnum(ContactSubject, { message: 'Chủ đề liên hệ không hợp lệ' })
  subject?: ContactSubject;
}

export class UpdateContactStatusDto {
  @IsOptional()
  @IsEnum(ContactStatus, { message: 'Trạng thái không hợp lệ' })
  status?: ContactStatus;

  @IsOptional()
  @IsString()
  notes?: string;
}
