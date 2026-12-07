import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { Types } from 'mongoose';
import { AccountRepository } from '../../modules/auth-user/account/repositories/account.repository';
import { Account } from '../../modules/auth-user/account/schemas/account.schema';

export interface JwtAccessPayload {
  _id: string;
  role?: string;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly accountRepository: AccountRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request & { user?: Account }>();
    const token = this.extractBearerToken(request);

    if (!token) {
      throw new UnauthorizedException('Không có token xác thực');
    }

    let payload: JwtAccessPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtAccessPayload>(token, {
        secret: this.configService.getOrThrow<string>('ACCESS_TOKEN_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Token không hợp lệ hoặc đã hết hạn');
    }

    if (!payload?._id || !Types.ObjectId.isValid(payload._id)) {
      throw new UnauthorizedException('Token không hợp lệ');
    }

    const user = await this.accountRepository.findById(payload._id, {
      select: '-password -otpCode',
    });

    if (!user || (user as Account).isDeleted) {
      throw new UnauthorizedException('Tài khoản không tồn tại hoặc đã bị vô hiệu hóa');
    }

    request.user = user as Account;
    return true;
  }

  private extractBearerToken(request: Request): string | null {
    const authHeader = request.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }
    const token = authHeader.slice(7).trim();
    return token.length > 0 ? token : null;
  }
}
