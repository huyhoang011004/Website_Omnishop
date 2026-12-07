import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { OAuth2Client } from 'google-auth-library';
import { Types } from 'mongoose';
import { parseDurationMs } from '../../../common/utils/duration.util';
import { EmailService, OTP_TTL_MINUTES } from '../../../common/utils/email.service';
import { AccountRepository } from '../account/repositories/account.repository';
import { Account, AccountRole } from '../account/schemas/account.schema';
import {
  ForgotPasswordDto,
  GoogleLoginDto,
  LoginDto,
  ResendOtpDto,
  ResetPasswordDto,
  SignupDto,
  VerifyOtpDto,
} from './dto/auth.dto';
import { SessionRepository } from './repositories/session.repository';

const DEFAULT_REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  private readonly oauthClient: OAuth2Client;

  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly sessionRepository: SessionRepository,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly emailService: EmailService,
  ) {
    const googleClientId = this.configService.get<string>('GOOGLE_CLIENT_ID');
    this.oauthClient = new OAuth2Client(googleClientId);
  }

  async signup(dto: SignupDto): Promise<void> {
    const email = dto.email.trim().toLowerCase();
    const existingEmail = await this.accountRepository.findByEmail(email);
    if (existingEmail) {
      throw new ConflictException('Email đã được đăng ký');
    }

    const existingPhone = await this.accountRepository.findByPhone(dto.phone);
    if (existingPhone) {
      throw new ConflictException('Số điện thoại đã được đăng ký');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);
    const otpCode = this.generateOtp();
    const otpExpires = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);

    await this.accountRepository.create({
      name: dto.name.trim(),
      email,
      password: hashedPassword,
      phone: dto.phone.trim(),
      role: AccountRole.USER,
      isVerified: false,
      otpCode,
      otpExpires,
    });

    await this.emailService.sendOTPEmail(email, otpCode, 'signup');
  }

  async verifyOtp(dto: VerifyOtpDto): Promise<void> {
    const email = dto.email.trim().toLowerCase();
    const user = await this.accountRepository.findByEmailWithSecrets(email);
    if (!user) {
      throw new BadRequestException('Tài khoản không tồn tại');
    }
    if (user.isVerified) {
      throw new BadRequestException('Tài khoản đã được xác thực trước đó');
    }
    if (!user.otpCode || user.otpCode !== dto.otpCode.trim()) {
      throw new BadRequestException('Mã OTP không chính xác');
    }
    if (!user.otpExpires || user.otpExpires.getTime() < Date.now()) {
      throw new BadRequestException('Mã OTP đã hết hạn');
    }

    await this.accountRepository.updateById(String(user._id), {
      isVerified: true,
      otpCode: null,
      otpExpires: null,
    });
  }

  async resendOtp(dto: ResendOtpDto): Promise<void> {
    const email = dto.email.trim().toLowerCase();
    const user = await this.accountRepository.findByEmail(email);
    if (!user) {
      throw new BadRequestException('Email không tồn tại trong hệ thống');
    }
    if (user.isVerified) {
      throw new BadRequestException('Tài khoản đã được xác thực');
    }

    const otpCode = this.generateOtp();
    const otpExpires = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);

    await this.accountRepository.updateById(String(user._id), { otpCode, otpExpires });
    await this.emailService.sendOTPEmail(email, otpCode, 'signup');
  }

  async login(dto: LoginDto): Promise<TokenPair> {
    const email = dto.email.trim().toLowerCase();
    const user = await this.accountRepository.findByEmailWithSecrets(email);
    if (!user) {
      throw new UnauthorizedException('Email hoặc mật khẩu không chính xác');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Email hoặc mật khẩu không chính xác');
    }

    if (!user.isVerified) {
      throw new ForbiddenException('Tài khoản chưa được xác thực email');
    }

    if (user.isDeleted) {
      await this.accountRepository.updateById(String(user._id), {
        isDeleted: false,
        deletedAt: null,
      });
    }

    return this.issueTokenPair(user);
  }

  async googleLogin(dto: GoogleLoginDto): Promise<TokenPair> {
    const googleClientId = this.configService.get<string>('GOOGLE_CLIENT_ID')?.trim();
    if (!googleClientId) {
      throw new UnauthorizedException('Google OAuth chưa được cấu hình');
    }

    let email: string | undefined;
    let name: string | undefined;
    let googleId: string | undefined;
    let picture: string | undefined;

    try {
      const ticket = await this.oauthClient.verifyIdToken({
        idToken: dto.idToken,
        audience: googleClientId,
      });
      const payload = ticket.getPayload();
      if (!payload || !payload.email || !payload.email_verified) {
        throw new UnauthorizedException('Google ID Token không hợp lệ');
      }
      email = payload.email.trim().toLowerCase();
      name = payload.name?.trim() || email.split('@')[0];
      googleId = payload.sub;
      picture = payload.picture;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Xác thực Google ID Token thất bại');
    }

    let user = await this.accountRepository.findByEmail(email);
    if (!user) {
      const randomPassword = await bcrypt.hash(crypto.randomBytes(24).toString('hex'), 10);
      user = await this.accountRepository.create({
        name,
        email,
        password: randomPassword,
        googleId,
        avatar: picture ?? '',
        role: AccountRole.USER,
        isVerified: true,
      });
    } else if (!user.googleId || user.isDeleted) {
      const updated = await this.accountRepository.updateById(String(user._id), {
        ...(user.googleId ? {} : { googleId }),
        ...(user.isDeleted ? { isDeleted: false, deletedAt: null } : {}),
        isVerified: true,
      });
      if (updated) {
        user = updated;
      }
    }

    return this.issueTokenPair(user);
  }

  async refresh(refreshToken: string | undefined): Promise<TokenPair> {
    if (!refreshToken) {
      throw new UnauthorizedException('Thiếu refresh token');
    }

    // Thu hồi nguyên tử bằng findOneAndDelete để tránh race condition khi gọi refresh song song
    const existingSession = await this.sessionRepository.deleteByRefreshToken(refreshToken);
    if (!existingSession || existingSession.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException('Refresh token không hợp lệ hoặc đã hết hạn');
    }

    const user = await this.accountRepository.findById(String(existingSession.userId));
    if (!user || user.isDeleted) {
      throw new UnauthorizedException('Tài khoản không tồn tại hoặc đã bị khóa');
    }

    return this.issueTokenPair(user);
  }

  async logout(refreshToken: string | undefined): Promise<void> {
    if (refreshToken) {
      await this.sessionRepository.deleteByRefreshToken(refreshToken);
    }
  }

  async forgotPassword(dto: ForgotPasswordDto): Promise<void> {
    const email = dto.email.trim().toLowerCase();
    const user = await this.accountRepository.findByEmail(email);
    if (!user) {
      throw new BadRequestException('Email không tồn tại trong hệ thống');
    }

    const otpCode = this.generateOtp();
    const otpExpires = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);

    await this.accountRepository.updateById(String(user._id), { otpCode, otpExpires });
    await this.emailService.sendOTPEmail(email, otpCode, 'reset-password');
  }

  async resetPassword(dto: ResetPasswordDto): Promise<void> {
    const email = dto.email.trim().toLowerCase();
    const user = await this.accountRepository.findByEmailWithSecrets(email);
    if (!user) {
      throw new BadRequestException('Tài khoản không tồn tại');
    }
    if (!user.otpCode || user.otpCode !== dto.otpCode.trim()) {
      throw new BadRequestException('Mã OTP không chính xác');
    }
    if (!user.otpExpires || user.otpExpires.getTime() < Date.now()) {
      throw new BadRequestException('Mã OTP đã hết hạn');
    }

    const hashedPassword = await bcrypt.hash(dto.newPassword, 10);
    await this.accountRepository.updateById(String(user._id), {
      password: hashedPassword,
      otpCode: null,
      otpExpires: null,
    });
    await this.sessionRepository.deleteAllByUserId(user._id);
  }

  private generateOtp(): string {
    return String(crypto.randomInt(100000, 1000000));
  }

  private async issueTokenPair(user: Account): Promise<TokenPair> {
    const accessSecret = this.configService.getOrThrow<string>('ACCESS_TOKEN_SECRET');
    const accessExpiresIn = this.configService.get<string>('ACCESS_TOKEN_EXPIRES_IN') ?? '15m';

    const accessToken = await this.jwtService.signAsync(
      { _id: String(user._id), role: user.role },
      {
        secret: accessSecret,
        expiresIn: accessExpiresIn as `${number}${'s' | 'm' | 'h' | 'd'}`,
      },
    );

    const refreshToken = crypto.randomBytes(48).toString('hex');
    const refreshTtlMs = parseDurationMs(
      this.configService.get<string>('REFRESH_TOKEN_EXPIRES_IN'),
      DEFAULT_REFRESH_TTL_MS,
    );
    await this.sessionRepository.create({
      userId: new Types.ObjectId(String(user._id)),
      refreshToken,
      expiresAt: new Date(Date.now() + refreshTtlMs),
    });

    return { accessToken, refreshToken };
  }
}
