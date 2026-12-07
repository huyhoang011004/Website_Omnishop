import { IsEmail, IsNotEmpty, IsOptional, IsString, Matches, MinLength } from 'class-validator';
import { VN_PHONE_REGEX } from '../../account/dto/update-profile.dto';

export class SignupDto {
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
}

export class VerifyOtpDto {
  @IsEmail({}, { message: 'Email không hợp lệ' })
  email!: string;

  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập mã OTP' })
  otpCode!: string;
}

export class ResendOtpDto {
  @IsEmail({}, { message: 'Email không hợp lệ' })
  email!: string;
}

export class LoginDto {
  @IsEmail({}, { message: 'Email không hợp lệ' })
  email!: string;

  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập mật khẩu' })
  password!: string;
}

export class GoogleLoginDto {
  @IsString()
  @IsNotEmpty({ message: 'Thiếu Google idToken' })
  idToken!: string;
}

export class RefreshTokenDto {
  @IsString()
  @IsOptional()
  refreshToken?: string;
}

export class ForgotPasswordDto {
  @IsEmail({}, { message: 'Email không hợp lệ' })
  email!: string;
}

export class ResetPasswordDto {
  @IsEmail({}, { message: 'Email không hợp lệ' })
  email!: string;

  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập mã OTP' })
  otpCode!: string;

  @IsString()
  @MinLength(6, { message: 'Mật khẩu mới phải có ít nhất 6 ký tự' })
  newPassword!: string;
}
