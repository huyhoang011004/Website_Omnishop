import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { Types } from 'mongoose';
import { AccountRepository } from '../../modules/auth-user/account/repositories/account.repository';
import { Account } from '../../modules/auth-user/account/schemas/account.schema';
import { JwtAccessPayload } from './jwt-auth.guard';

@Injectable()
export class OptionalJwtGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly accountRepository: AccountRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request & { user?: Account | null }>();
    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      request.user = null;
      return true;
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      request.user = null;
      return true;
    }

    try {
      const payload = await this.jwtService.verifyAsync<JwtAccessPayload>(token, {
        secret: this.configService.getOrThrow<string>('ACCESS_TOKEN_SECRET'),
      });
      if (!payload?._id || !Types.ObjectId.isValid(payload._id)) {
        request.user = null;
        return true;
      }
      const user = await this.accountRepository.findById(payload._id, {
        select: '-password -otpCode',
      });
      request.user = user && !(user as Account).isDeleted ? (user as Account) : null;
    } catch {
      request.user = null;
    }

    return true;
  }
}
