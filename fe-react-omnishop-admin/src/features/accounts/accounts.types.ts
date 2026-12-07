import type { User, UserRole } from '@/types';

export type AccountFilterStatus = 'all' | 'active' | 'deleted';

export interface GetUsersParams {
  status: AccountFilterStatus;
  page: number;
  limit?: number;
  search?: string;
}

export interface GetUsersResponse {
  currentPage: number;
  totalPages: number;
  totalUsers: number;
  users: User[];
}

export interface CreateAccountPayload {
  name: string;
  email: string;
  password: string;
  phone: string;
  role: UserRole;
}

export interface UpdateAccountPayload {
  name: string;
  email: string;
  phone: string;
  address?: string;
  role: UserRole;
  isDeleted?: boolean;
}

export interface AccountMutationResponse {
  message?: string;
  user?: User;
}
