import { jest } from '@jest/globals';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { Types } from 'mongoose';
import type { EmailService as EmailServiceType } from '../../../common/utils/email.service';
import { AccountRepository } from '../account/repositories/account.repository';
import { AccountRole } from '../account/schemas/account.schema';
import { SessionRepository } from './repositories/session.repository';

import type { AuthService as AuthServiceType } from './auth.service';

jest.unstable_mockModule('@nestjs/config', () => ({
  ConfigService: class ConfigService {},
}));
jest.unstable_mockModule('@nestjs/jwt', () => ({
  JwtService: class JwtService {},
}));

let AuthServiceCtor: typeof AuthServiceType;
let otpTtlMinutes: number;

beforeAll(async () => {
  ({ AuthService: AuthServiceCtor } = await import('./auth.service'));
  ({ OTP_TTL_MINUTES: otpTtlMinutes } = await import('../../../common/utils/email.service'));
});

describe('AuthService Spec-locked Tests', () => {
  let service: AuthServiceType;
  let accountRepository: {
    findById: jest.Mock<(...args: unknown[]) => Promise<unknown>>;
    findByEmail: jest.Mock<(...args: unknown[]) => Promise<unknown>>;
    findByEmailWithSecrets: jest.Mock<(...args: unknown[]) => Promise<unknown>>;
    findByPhone: jest.Mock<(...args: unknown[]) => Promise<unknown>>;
    create: jest.Mock<(...args: unknown[]) => Promise<unknown>>;
    updateById: jest.Mock<(...args: unknown[]) => Promise<unknown>>;
  };
  let sessionRepository: {
    findByRefreshToken: jest.Mock<(...args: unknown[]) => Promise<unknown>>;
    deleteByRefreshToken: jest.Mock<(...args: unknown[]) => Promise<unknown>>;
    deleteAllByUserId: jest.Mock<(...args: unknown[]) => Promise<unknown>>;
    create: jest.Mock<(...args: unknown[]) => Promise<unknown>>;
  };
  let jwtService: { signAsync: jest.Mock<(...args: unknown[]) => Promise<string>> };
  let configService: {
    get: jest.Mock<(key: string) => string | undefined>;
    getOrThrow: jest.Mock<(key: string) => string>;
  };
  let emailService: { sendOTPEmail: jest.Mock<(...args: unknown[]) => Promise<void>> };

  beforeEach(() => {
    accountRepository = {
      findById: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
      findByEmail: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
      findByEmailWithSecrets: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
      findByPhone: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
      create: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
      updateById: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
    };
    sessionRepository = {
      findByRefreshToken: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
      deleteByRefreshToken: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
      deleteAllByUserId: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
      create: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
    };
    jwtService = {
      signAsync: jest.fn<(...args: unknown[]) => Promise<string>>().mockResolvedValue('new.jwt.access'),
    };
    configService = {
      get: jest.fn<(key: string) => string | undefined>().mockReturnValue(undefined),
      getOrThrow: jest.fn<(key: string) => string>().mockReturnValue('test-access-secret'),
    };
    emailService = {
      sendOTPEmail: jest.fn<(...args: unknown[]) => Promise<void>>().mockResolvedValue(undefined),
    };

    service = new AuthServiceCtor(
      accountRepository as unknown as AccountRepository,
      sessionRepository as unknown as SessionRepository,
      jwtService as unknown as JwtService,
      configService as unknown as ConfigService,
      emailService as unknown as EmailServiceType,
    );
  });

  it('refresh thực hiện rotation: thu hồi token cũ và cấp cặp token mới', async () => {
    const userId = new Types.ObjectId();
    sessionRepository.deleteByRefreshToken.mockResolvedValue({
      _id: new Types.ObjectId(),
      userId,
      refreshToken: 'old-refresh-token',
      expiresAt: new Date(Date.now() + 60_000),
    });
    accountRepository.findById.mockResolvedValue({
      _id: userId,
      role: AccountRole.USER,
      isDeleted: false,
    });
    sessionRepository.create.mockResolvedValue({});

    const result = await service.refresh('old-refresh-token');

    expect(sessionRepository.deleteByRefreshToken).toHaveBeenCalledWith('old-refresh-token');
    expect(sessionRepository.create).toHaveBeenCalledWith(expect.objectContaining({ userId }));
    expect(result.accessToken).toBe('new.jwt.access');
    expect(result.refreshToken).toBeTruthy();
    expect(result.refreshToken).not.toBe('old-refresh-token');
  });

  it('refresh từ chối token không tồn tại hoặc đã bị thu hồi với 401', async () => {
    sessionRepository.deleteByRefreshToken.mockResolvedValue(null);
    await expect(service.refresh('revoked-or-unknown-token')).rejects.toThrow(UnauthorizedException);
  });

  it('forgotPassword đặt TTL OTP thống nhất 5 phút và gửi email', async () => {
    const userId = new Types.ObjectId();
    accountRepository.findByEmail.mockResolvedValue({
      _id: userId,
      email: 'user@example.com',
    });

    const before = Date.now();
    await service.forgotPassword({ email: 'user@example.com' });
    const after = Date.now();

    const updateCall = accountRepository.updateById.mock.calls[0];
    const updatePayload = updateCall[1] as { otpExpires: Date; otpCode: string };
    const expectedMin = before + otpTtlMinutes * 60 * 1000;
    const expectedMax = after + otpTtlMinutes * 60 * 1000;

    expect(updatePayload.otpExpires.getTime()).toBeGreaterThanOrEqual(expectedMin);
    expect(updatePayload.otpExpires.getTime()).toBeLessThanOrEqual(expectedMax);
    expect(emailService.sendOTPEmail).toHaveBeenCalledWith(
      'user@example.com',
      updatePayload.otpCode,
      'reset-password',
    );
  });

  it('signup tạo tài khoản chưa xác thực và ném ConflictException nếu email trùng', async () => {
    accountRepository.findByEmail.mockResolvedValue({ _id: new Types.ObjectId() });
    await expect(
      service.signup({
        name: 'Test',
        email: 'dup@example.com',
        password: 'password123',
        phone: '0901234567',
      }),
    ).rejects.toThrow(ConflictException);

    accountRepository.findByEmail.mockResolvedValue(null);
    accountRepository.findByPhone.mockResolvedValue(null);
    accountRepository.create.mockResolvedValue({ _id: new Types.ObjectId() });

    await service.signup({
      name: 'Test',
      email: 'new@example.com',
      password: 'password123',
      phone: '0901234567',
    });
    expect(accountRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'new@example.com', isVerified: false }),
    );
    expect(emailService.sendOTPEmail).toHaveBeenCalledWith('new@example.com', expect.any(String), 'signup');
  });

  it('verifyOtp từ chối OTP sai hoặc hết hạn và kích hoạt khi hợp lệ', async () => {
    const userId = new Types.ObjectId();
    accountRepository.findByEmailWithSecrets.mockResolvedValue({
      _id: userId,
      isVerified: false,
      otpCode: '123456',
      otpExpires: new Date(Date.now() + 60_000),
    });

    await expect(service.verifyOtp({ email: 'a@b.com', otpCode: '000000' })).rejects.toThrow(
      BadRequestException,
    );

    accountRepository.findByEmailWithSecrets.mockResolvedValue({
      _id: userId,
      isVerified: false,
      otpCode: '123456',
      otpExpires: new Date(Date.now() - 1000),
    });
    await expect(service.verifyOtp({ email: 'a@b.com', otpCode: '123456' })).rejects.toThrow(
      BadRequestException,
    );

    accountRepository.findByEmailWithSecrets.mockResolvedValue({
      _id: userId,
      isVerified: false,
      otpCode: '123456',
      otpExpires: new Date(Date.now() + 60_000),
    });
    await service.verifyOtp({ email: 'a@b.com', otpCode: '123456' });
    expect(accountRepository.updateById).toHaveBeenCalledWith(
      String(userId),
      expect.objectContaining({ isVerified: true, otpCode: null, otpExpires: null }),
    );
  });

  it('login chặn tài khoản chưa verify (403) và tự khôi phục tài khoản soft-deleted', async () => {
    const userId = new Types.ObjectId();
    const passwordHash = await bcrypt.hash('secret123', 4);
    accountRepository.findByEmailWithSecrets.mockResolvedValue({
      _id: userId,
      role: AccountRole.USER,
      password: passwordHash,
      isVerified: false,
      isDeleted: false,
    });

    await expect(
      service.login({ email: 'u@example.com', password: 'secret123' }),
    ).rejects.toThrow(ForbiddenException);

    accountRepository.findByEmailWithSecrets.mockResolvedValue({
      _id: userId,
      role: AccountRole.USER,
      password: passwordHash,
      isVerified: true,
      isDeleted: true,
    });
    configService.get.mockImplementation((key: string) =>
      key === 'REFRESH_TOKEN_EXPIRES_IN' ? '1d' : undefined,
    );

    const before = Date.now();
    await service.login({ email: 'u@example.com', password: 'secret123' });
    expect(accountRepository.updateById).toHaveBeenCalledWith(String(userId), {
      isDeleted: false,
      deletedAt: null,
    });
    const createdSession = sessionRepository.create.mock.calls[0][0] as { expiresAt: Date };
    expect(createdSession.expiresAt.getTime()).toBeGreaterThanOrEqual(before + 86_400_000 - 1000);
    expect(createdSession.expiresAt.getTime()).toBeLessThanOrEqual(Date.now() + 86_400_000 + 1000);
  });

  it('resetPassword đổi mật khẩu và thu hồi toàn bộ session', async () => {
    const userId = new Types.ObjectId();
    accountRepository.findByEmailWithSecrets.mockResolvedValue({
      _id: userId,
      otpCode: '654321',
      otpExpires: new Date(Date.now() + 60_000),
    });

    await service.resetPassword({
      email: 'u@example.com',
      otpCode: '654321',
      newPassword: 'newpassword123',
    });
    expect(sessionRepository.deleteAllByUserId).toHaveBeenCalledWith(userId);
  });
});
