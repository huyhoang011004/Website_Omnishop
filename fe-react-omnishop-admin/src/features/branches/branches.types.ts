import type { Branch } from '@/types';

export type BranchFilterStatus = 'all' | 'active' | 'inactive';

export interface BranchPayload {
  name: string;
  address: string;
  phone: string;
  managerName?: string;
  isActive: boolean;
}

export interface BranchMutationResponse {
  message?: string;
  data?: Branch;
}
