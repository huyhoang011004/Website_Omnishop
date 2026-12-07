import { httpClient } from '@/lib/http-client';
import type {
  AccountMutationResponse,
  CreateAccountPayload,
  GetUsersParams,
  GetUsersResponse,
  UpdateAccountPayload,
} from './accounts.types';

export const accountsService = {
  getUsers(params: GetUsersParams): Promise<GetUsersResponse> {
    return httpClient.get<GetUsersResponse>('/accounts/admin/get-all-users', {
      params: {
        status: params.status,
        page: params.page,
        limit: params.limit ?? 8,
        search: params.search ?? '',
      },
    });
  },

  createUser(payload: CreateAccountPayload): Promise<AccountMutationResponse> {
    return httpClient.post<AccountMutationResponse>('/accounts/admin/create', payload);
  },

  updateUser(id: string, payload: UpdateAccountPayload): Promise<AccountMutationResponse> {
    return httpClient.put<AccountMutationResponse>(`/accounts/admin/update/${id}`, payload);
  },

  softDeleteUser(id: string): Promise<AccountMutationResponse> {
    return httpClient.patch<AccountMutationResponse>(`/accounts/admin/soft-delete/${id}`);
  },

  hardDeleteUser(id: string): Promise<AccountMutationResponse> {
    return httpClient.delete<AccountMutationResponse>(`/accounts/admin/delete/${id}`);
  },
};
