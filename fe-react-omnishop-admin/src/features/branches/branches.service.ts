import { httpClient } from '@/lib/http-client';
import type { Branch } from '@/types';
import type { BranchMutationResponse, BranchPayload } from './branches.types';

type GetBranchesRawResponse = Branch[] | { data?: Branch[] };

export const branchesService = {
  async getAll(): Promise<Branch[]> {
    const res = await httpClient.get<GetBranchesRawResponse>('/branches', {
      params: { all: true },
    });
    if (Array.isArray(res)) return res;
    return res.data ?? [];
  },

  create(payload: BranchPayload): Promise<BranchMutationResponse> {
    return httpClient.post<BranchMutationResponse>('/branches', payload);
  },

  update(id: string, payload: Partial<BranchPayload>): Promise<BranchMutationResponse> {
    return httpClient.patch<BranchMutationResponse>(`/branches/${id}`, payload);
  },

  remove(id: string): Promise<BranchMutationResponse> {
    return httpClient.delete<BranchMutationResponse>(`/branches/${id}`);
  },
};
