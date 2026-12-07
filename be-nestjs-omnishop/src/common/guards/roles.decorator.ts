import { SetMetadata } from '@nestjs/common';
import { AccountRole } from '../../modules/auth-user/account/schemas/account.schema';

export const ROLES_KEY = 'roles';

export const Roles = (...roles: AccountRole[]) => SetMetadata(ROLES_KEY, roles);
