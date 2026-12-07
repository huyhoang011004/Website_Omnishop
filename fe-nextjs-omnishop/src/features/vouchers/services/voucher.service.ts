import { serverFetchJson } from '@/lib/server-fetch';
import type { ApiResponse } from '@/types/common';
import type { Voucher } from '@/types/voucher';

export async function getPublicVouchers(): Promise<Voucher[]> {
  const res = await serverFetchJson<ApiResponse<Voucher[]> | Voucher[]>('/vouchers', {
    revalidate: 300,
    tags: ['vouchers'],
  });
  if (!res) return [];
  if (Array.isArray(res)) return res;
  return Array.isArray(res.data) ? res.data : [];
}
