import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { BranchScopedRequest } from './branch-scope.guard';

export const ScopedBranchId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string | undefined => {
    const request = ctx.switchToHttp().getRequest<BranchScopedRequest>();
    return request.scopedBranchId;
  },
);
