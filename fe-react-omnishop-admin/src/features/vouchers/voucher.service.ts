import { httpClient } from '@/lib/http-client';
import type { Voucher, VoucherPayload } from './voucher.types';

interface VoucherListResponse {
  success?: boolean;
  data?: Voucher[];
}

interface VoucherMutationResponse {
  success?: boolean;
  message?: string;
  data?: Voucher;
}

export const voucherService = {
  getAll: async (): Promise<Voucher[]> => {
    const res = await httpClient.get<VoucherListResponse>('/vouchers/admin');
    return res.data ?? [];
  },

  create: async (payload: VoucherPayload): Promise<VoucherMutationResponse> => {
    return httpClient.post<VoucherMutationResponse>('/vouchers', payload);
  },

  update: async (
    id: string,
    payload: Partial<VoucherPayload>,
  ): Promise<VoucherMutationResponse> => {
    return httpClient.put<VoucherMutationResponse>(`/vouchers/${id}`, payload);
  },

  remove: async (id: string): Promise<VoucherMutationResponse> => {
    return httpClient.delete<VoucherMutationResponse>(`/vouchers/${id}`);
  },
};
