import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Account, AccountRole } from '../../modules/auth-user/account/schemas/account.schema';

export interface BranchScopedRequest {
  user?: Account | null;
  scopedBranchId?: string;
  query?: Record<string, unknown>;
  body?: Record<string, unknown>;
}

@Injectable()
export class BranchScopeGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<BranchScopedRequest>();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('Bạn không có quyền truy cập tài nguyên này');
    }

    const requestedBranchId =
      typeof request.query?.branchId === 'string' && request.query.branchId.trim()
        ? request.query.branchId.trim()
        : typeof request.body?.branchId === 'string' && request.body.branchId.trim()
          ? request.body.branchId.trim()
          : undefined;

    if (user.role === AccountRole.ADMIN) {
      request.scopedBranchId = requestedBranchId;
      return true;
    }

    if (user.role === AccountRole.BRANCH_MANAGER || user.role === AccountRole.STAFF) {
      const assignedBranchId = user.assignedBranch ? String(user.assignedBranch) : '';
      if (!assignedBranchId) {
        throw new ForbiddenException('Tài khoản chưa được gán chi nhánh quản lý');
      }
      if (requestedBranchId && requestedBranchId !== assignedBranchId) {
        throw new ForbiddenException('Bạn không có quyền truy cập dữ liệu của chi nhánh khác');
      }
      request.scopedBranchId = assignedBranchId;
      return true;
    }

    throw new ForbiddenException('Bạn không có quyền truy cập tài nguyên này');
  }
}
