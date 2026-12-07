import { jest } from '@jest/globals';
import { UnauthorizedException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { JwtService } from '@nestjs/jwt';
import { OAuth2Client } from 'google-auth-library';
import { Types } from 'mongoose';
import type { EmailService as EmailServiceType } from '../../../common/utils/email.service';
import { AccountRepository } from '../account/repositories/account.repository';
import { AccountRole } from '../account/schemas/account.schema';
import type { AuthService as AuthServiceType } from './auth.service';
import { SessionRepository } from './repositories/session.repository';

jest.unstable_mockModule('@nestjs/config', () => ({ ConfigService: class ConfigService {} }));
jest.unstable_mockModule('@nestjs/jwt', () => ({ JwtService: class JwtService {} }));

let AuthServiceCtor: typeof AuthServiceType;

beforeAll(async () => {
  ({ AuthService: AuthServiceCtor } = await import('./auth.service'));
});

describe('AuthService Google OAuth Tests', () => {
  let service: AuthServiceType;
  let accountRepository: {
    findByEmail: jest.Mock<(...args: unknown[]) => Promise<unknown>>;
    create: jest.Mock<(...args: unknown[]) => Promise<unknown>>;
    updateById: jest.Mock<(...args: unknown[]) => Promise<unknown>>;
  };
  let sessionRepository: { create: jest.Mock<(...args: unknown[]) => Promise<unknown>> };
  let configService: {
    get: jest.Mock<(key: string) => string | undefined>;
    getOrThrow: jest.Mock<(key: string) => string>;
  };

  beforeEach(() => {
    accountRepository = {
      findByEmail: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
      create: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
      updateById: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
    };
    sessionRepository = { create: jest.fn<(...args: unknown[]) => Promise<unknown>>() };
    configService = {
      get: jest.fn<(key: string) => string | undefined>().mockReturnValue(undefined),
      getOrThrow: jest.fn<(key: string) => string>().mockReturnValue('test-access-secret'),
    };
    const jwtService = {
      signAsync: jest.fn<(...args: unknown[]) => Promise<string>>().mockResolvedValue('new.jwt.access'),
    };
    const emailService = {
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

  it('googleLogin từ chối khi thiếu GOOGLE_CLIENT_ID (fail-closed)', async () => {
    await expect(service.googleLogin({ idToken: 'any.google.id.token' })).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('googleLogin từ chối idToken giả mạo với 401 UnauthorizedException', async () => {
    configService.get.mockImplementation((key: string) =>
      key === 'GOOGLE_CLIENT_ID' ? 'test-google-client-id' : undefined,
    );
    await expect(service.googleLogin({ idToken: 'fake.google.id.token' })).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('googleLogin tạo user mới khi idToken hợp lệ', async () => {
    const userId = new Types.ObjectId();
    configService.get.mockImplementation((key: string) =>
      key === 'GOOGLE_CLIENT_ID' ? 'test-google-client-id' : undefined,
    );
    const verifySpy = jest
      .spyOn(OAuth2Client.prototype, 'verifyIdToken')
      .mockImplementation(async () => ({
        getPayload: () => ({
          email: 'google@example.com',
          email_verified: true,
          name: 'Google User',
          sub: 'google-sub-123',
        }),
      }) as never);

    accountRepository.findByEmail.mockResolvedValue(null);
    accountRepository.create.mockResolvedValue({
      _id: userId,
      role: AccountRole.USER,
      email: 'google@example.com',
    });

    try {
      const tokens = await service.googleLogin({ idToken: 'valid.id.token' });
      expect(accountRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          email: 'google@example.com',
          googleId: 'google-sub-123',
          isVerified: true,
        }),
      );
      expect(tokens.accessToken).toBe('new.jwt.access');
    } finally {
      verifySpy.mockRestore();
    }
  });
});
