import { jest } from '@jest/globals';
import { ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { Reflector } from '@nestjs/core';
import type { JwtService } from '@nestjs/jwt';
import { Types } from 'mongoose';
import { AccountRepository } from '../../modules/auth-user/account/repositories/account.repository';
import { Account, AccountRole } from '../../modules/auth-user/account/schemas/account.schema';

import type { JwtAuthGuard as JwtAuthGuardType } from './jwt-auth.guard';
import type { OptionalJwtGuard as OptionalJwtGuardType } from './optional-jwt.guard';
import type { RolesGuard as RolesGuardType } from './roles.guard';

jest.unstable_mockModule('@nestjs/config', () => ({
  ConfigService: class ConfigService {},
}));
jest.unstable_mockModule('@nestjs/jwt', () => ({
  JwtService: class JwtService {},
}));

let JwtAuthGuardCtor: typeof JwtAuthGuardType;
let OptionalJwtGuardCtor: typeof OptionalJwtGuardType;
let RolesGuardCtor: typeof RolesGuardType;

beforeAll(async () => {
  ({ JwtAuthGuard: JwtAuthGuardCtor } = await import('./jwt-auth.guard'));
  ({ OptionalJwtGuard: OptionalJwtGuardCtor } = await import('./optional-jwt.guard'));
  ({ RolesGuard: RolesGuardCtor } = await import('./roles.guard'));
});

function createMockExecutionContext(
  headers: Record<string, string> = {},
  user?: Partial<Account> | null,
): ExecutionContext {
  const request: Record<string, unknown> = { headers, user };
  return {
    switchToHttp: () => ({
      getRequest: () => request,
    }),
    getHandler: () => (() => undefined),
    getClass: () => class DummyController {},
  } as unknown as ExecutionContext;
}

describe('Guards Spec-locked Tests (JwtAuthGuard & RolesGuard)', () => {
  let jwtAuthGuard: JwtAuthGuardType;
  let jwtService: { verifyAsync: jest.Mock<(...args: unknown[]) => Promise<unknown>> };
  let configService: { getOrThrow: jest.Mock<() => string> };
  let accountRepository: { findById: jest.Mock<(...args: unknown[]) => Promise<unknown>> };

  beforeEach(() => {
    jwtService = { verifyAsync: jest.fn<(...args: unknown[]) => Promise<unknown>>() };
    configService = { getOrThrow: jest.fn<() => string>().mockReturnValue('test-access-secret') };
    accountRepository = { findById: jest.fn<(...args: unknown[]) => Promise<unknown>>() };

    jwtAuthGuard = new JwtAuthGuardCtor(
      jwtService as unknown as JwtService,
      configService as unknown as ConfigService,
      accountRepository as unknown as AccountRepository,
    );
  });

  it('trả 401 khi không có Authorization Bearer token', async () => {
    const ctx = createMockExecutionContext({});
    await expect(jwtAuthGuard.canActivate(ctx)).rejects.toThrow(UnauthorizedException);
  });

  it('trả 401 khi token hết hạn hoặc giả mạo', async () => {
    jwtService.verifyAsync.mockRejectedValue(new Error('jwt expired'));
    const ctx = createMockExecutionContext({ authorization: 'Bearer invalid.token.here' });

    await expect(jwtAuthGuard.canActivate(ctx)).rejects.toThrow(UnauthorizedException);
  });

  it('trả 401 khi user đã bị xóa khỏi DB (null)', async () => {
    const id = new Types.ObjectId().toString();
    jwtService.verifyAsync.mockResolvedValue({ _id: id });
    accountRepository.findById.mockResolvedValue(null);

    const ctx = createMockExecutionContext({ authorization: 'Bearer valid.token' });
    await expect(jwtAuthGuard.canActivate(ctx)).rejects.toThrow(UnauthorizedException);
  });

  it('trả 401 khi user có isDeleted: true', async () => {
    const id = new Types.ObjectId().toString();
    jwtService.verifyAsync.mockResolvedValue({ _id: id });
    accountRepository.findById.mockResolvedValue({
      _id: id,
      role: AccountRole.USER,
      isDeleted: true,
    });

    const ctx = createMockExecutionContext({ authorization: 'Bearer valid.token' });
    await expect(jwtAuthGuard.canActivate(ctx)).rejects.toThrow(UnauthorizedException);
  });

  it('cho phép truy cập và gắn req.user khi token và account hợp lệ', async () => {
    const id = new Types.ObjectId().toString();
    const account = { _id: id, role: AccountRole.USER, isDeleted: false };
    jwtService.verifyAsync.mockResolvedValue({ _id: id });
    accountRepository.findById.mockResolvedValue(account);

    const ctx = createMockExecutionContext({ authorization: 'Bearer valid.token' });
    await expect(jwtAuthGuard.canActivate(ctx)).resolves.toBe(true);
    expect(ctx.switchToHttp().getRequest<{ user?: unknown }>().user).toEqual(account);
  });

  describe('RolesGuard', () => {
    let rolesGuard: RolesGuardType;
    let reflector: { getAllAndOverride: jest.Mock<() => AccountRole[]> };

    beforeEach(() => {
      reflector = { getAllAndOverride: jest.fn<() => AccountRole[]>() };
      rolesGuard = new RolesGuardCtor(reflector as unknown as Reflector);
    });

    it('trả 403 khi user thường gọi admin route', () => {
      reflector.getAllAndOverride.mockReturnValue([AccountRole.ADMIN]);
      const ctx = createMockExecutionContext({}, { role: AccountRole.USER });

      expect(() => rolesGuard.canActivate(ctx)).toThrow(ForbiddenException);
    });

    it('trả 403 khi staff gọi admin-only route', () => {
      reflector.getAllAndOverride.mockReturnValue([AccountRole.ADMIN]);
      const ctx = createMockExecutionContext({}, { role: AccountRole.STAFF });

      expect(() => rolesGuard.canActivate(ctx)).toThrow(ForbiddenException);
    });

    it('cho phép staff gọi staff route (@Roles(ADMIN, STAFF))', () => {
      reflector.getAllAndOverride.mockReturnValue([AccountRole.ADMIN, AccountRole.STAFF]);
      const ctx = createMockExecutionContext({}, { role: AccountRole.STAFF });

      expect(rolesGuard.canActivate(ctx)).toBe(true);
    });
  });

  describe('OptionalJwtGuard', () => {
    let optionalJwtGuard: OptionalJwtGuardType;

    beforeEach(() => {
      optionalJwtGuard = new OptionalJwtGuardCtor(
        jwtService as unknown as JwtService,
        configService as unknown as ConfigService,
        accountRepository as unknown as AccountRepository,
      );
    });

    it('cho qua với req.user = null khi không có Bearer token', async () => {
      const ctx = createMockExecutionContext({});
      await expect(optionalJwtGuard.canActivate(ctx)).resolves.toBe(true);
      expect(ctx.switchToHttp().getRequest<{ user?: unknown }>().user).toBeNull();
    });

    it('gắn req.user khi token hợp lệ và account chưa bị xóa', async () => {
      const id = new Types.ObjectId().toString();
      const account = { _id: id, role: AccountRole.USER, isDeleted: false };
      jwtService.verifyAsync.mockResolvedValue({ _id: id });
      accountRepository.findById.mockResolvedValue(account);

      const ctx = createMockExecutionContext({ authorization: 'Bearer valid.token' });
      await expect(optionalJwtGuard.canActivate(ctx)).resolves.toBe(true);
      expect(ctx.switchToHttp().getRequest<{ user?: unknown }>().user).toEqual(account);
    });

    it('đặt req.user = null khi user isDeleted: true hoặc token lỗi', async () => {
      const id = new Types.ObjectId().toString();
      jwtService.verifyAsync.mockResolvedValue({ _id: id });
      accountRepository.findById.mockResolvedValue({ _id: id, isDeleted: true });

      const ctx = createMockExecutionContext({ authorization: 'Bearer valid.token' });
      await expect(optionalJwtGuard.canActivate(ctx)).resolves.toBe(true);
      expect(ctx.switchToHttp().getRequest<{ user?: unknown }>().user).toBeNull();
    });
  });
});
