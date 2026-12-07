import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';
import { Account } from '../../modules/auth-user/account/schemas/account.schema';

export type AuthenticatedRequest = Request & { user?: Account | null };

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): Account | null | undefined => {
    const request = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    return request.user;
  },
);
