import { afterEach, describe, expect, it, vi } from 'vitest';
import { httpClient } from '@/lib/http-client';
import { normalizeOrder, orderService } from './order.service';
import type { AdminOrder } from './order.types';

const BASE_ORDER: AdminOrder = {
  _id: 'ord-1',
  user: 'user-1',
  orderItems: [],
  shippingAddress: {
    fullName: 'Nguyen Van A',
    phone: '0901234567',
    province: 'TP.HCM',
    district: 'Quận 1',
    ward: 'Bến Nghé',
    streetAddress: '123 Lê Lợi',
  },
  paymentMethod: 'COD',
  itemsPrice: 1000000,
  shippingPrice: 0,
  totalPrice: 1000000,
  orderStatus: 'Đang xử lý',
  isPaid: false,
  isDelivered: false,
};

describe('orderService', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('normalizes legacy Vietnamese order statuses', () => {
    expect(normalizeOrder({ ...BASE_ORDER, orderStatus: 'Đang xử lý' }).orderStatus).toBe(
      'Chờ xác nhận',
    );
    expect(normalizeOrder({ ...BASE_ORDER, orderStatus: 'Đã xác nhận' }).orderStatus).toBe(
      'Chờ lấy hàng',
    );
    expect(normalizeOrder({ ...BASE_ORDER, orderStatus: 'Đang giao hàng' }).orderStatus).toBe(
      'Đang giao',
    );
    expect(normalizeOrder({ ...BASE_ORDER, orderStatus: 'Đã hoàn thành' }).orderStatus).toBe(
      'Đã giao',
    );
  });

  it('passes pagination, status, branchId params and unwraps paginated items', async () => {
    const getSpy = vi.spyOn(httpClient, 'get').mockResolvedValue({
      items: [BASE_ORDER],
      total: 42,
      page: 2,
      limit: 20,
    });

    const result = await orderService.getAll({
      branchId: 'branch-1',
      page: 2,
      limit: 20,
      status: 'Đang giao',
    });

    expect(getSpy).toHaveBeenCalledWith('/orders', {
      params: {
        branchId: 'branch-1',
        page: 2,
        limit: 20,
        status: 'Đang giao',
      },
    });
    expect(result.total).toBe(42);
    expect(result.page).toBe(2);
    expect(result.items[0].orderStatus).toBe('Chờ xác nhận');
  });

  it('omits status when filter is all and unwraps nested data.items envelope', async () => {
    const getSpy = vi.spyOn(httpClient, 'get').mockResolvedValue({
      success: true,
      data: {
        items: [{ ...BASE_ORDER, orderStatus: 'Đã giao' }],
        total: 1,
        page: 1,
        limit: 20,
      },
    });

    const result = await orderService.getAll({ status: 'all' });

    expect(getSpy).toHaveBeenCalledWith('/orders', {
      params: {
        branchId: undefined,
        page: 1,
        limit: 20,
        status: undefined,
      },
    });
    expect(result.total).toBe(1);
    expect(result.items[0].orderStatus).toBe('Đã giao');
  });
});
