import { jest } from '@jest/globals';
import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';
import type { RevalidateService } from '../../../common/services/revalidate.service';
import type { FlashSaleService as FlashSaleServiceType } from './flash-sale.service';
import type { FlashSaleRepository } from './repositories/flash-sale.repository';
import type { FlashSale } from './schemas/flash-sale.schema';

jest.unstable_mockModule('@nestjs/config', () => ({
  ConfigService: class ConfigService {},
}));

let FlashSaleServiceCtor: typeof FlashSaleServiceType;

beforeAll(async () => {
  ({ FlashSaleService: FlashSaleServiceCtor } = await import('./flash-sale.service'));
});

describe('FlashSaleService [Spec-locked Test]', () => {
  let service: FlashSaleServiceType;
  let repository: {
    findActiveSale: jest.Mock<(now: Date) => Promise<FlashSale | null>>;
    findPaginatedForAdmin: jest.Mock<(p: number, l: number) => Promise<{ items: FlashSale[]; total: number }>>;
    findByIdPopulated: jest.Mock<(id: string) => Promise<FlashSale | null>>;
    findById: jest.Mock<(id: string, opts?: unknown) => Promise<FlashSale | null>>;
    create: jest.Mock<(data: Partial<FlashSale>) => Promise<FlashSale>>;
    updateById: jest.Mock<(id: string, update: unknown) => Promise<FlashSale | null>>;
    deleteById: jest.Mock<(id: string) => Promise<FlashSale | null>>;
  };
  let revalidateService: { revalidate: jest.Mock<() => Promise<void>> };

  const saleId = new Types.ObjectId();
  const productId = new Types.ObjectId();

  beforeEach(() => {
    repository = {
      findActiveSale: jest.fn(),
      findPaginatedForAdmin: jest.fn(),
      findByIdPopulated: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
      updateById: jest.fn(),
      deleteById: jest.fn(),
    };
    revalidateService = {
      revalidate: jest.fn<() => Promise<void>>().mockResolvedValue(undefined),
    };
    service = new FlashSaleServiceCtor(
      repository as unknown as FlashSaleRepository,
      revalidateService as unknown as RevalidateService,
    );
  });

  it('xác định đúng khung giờ Asia/Ho_Chi_Minh (09:00 GMT+7) ngay cả khi chạy dưới TZ=UTC', async () => {
    // 2026-12-06T02:30:00.000Z === 09:30:00 GMT+7 (khung giờ 9h)
    const utcMorningEqualVn930 = new Date('2026-12-06T02:30:00.000Z');

    repository.findActiveSale.mockResolvedValue({
      _id: saleId,
      name: 'Flash Sale 12.12',
      startDate: new Date('2026-12-01T00:00:00.000Z'),
      endDate: new Date('2026-12-31T23:59:59.000Z'),
      timeSlots: [9, 12, 15, 21],
      duration: 60,
      isActive: true,
      products: [
        {
          product: { _id: productId, name: 'iPhone 16' },
          flashSalePrice: 19990000,
          flashSaleStock: 10,
          soldCount: 0,
          userLimit: 1,
        },
      ],
    });

    const result = await service.getCurrentFlashSale(utcMorningEqualVn930);

    expect(result.data).not.toBeNull();
    expect(result.data && 'slot' in result.data ? result.data.slot : null).toBe(9);
    // 09:00:00 GMT+7 === 02:00:00.000Z
    expect(result.data && 'startTime' in result.data ? result.data.startTime : null).toBe(
      '2026-12-06T02:00:00.000Z',
    );
    // +60 phút === 03:00:00.000Z
    expect(result.data && 'endTime' in result.data ? result.data.endTime : null).toBe(
      '2026-12-06T03:00:00.000Z',
    );
  });

  it('trả về nextSlot đúng khi chưa tới khung giờ mở bán theo giờ Việt Nam', async () => {
    // 2026-12-06T04:15:00.000Z === 11:15:00 GMT+7 -> nextSlot phải là 12
    const utcEqualVn1115 = new Date('2026-12-06T04:15:00.000Z');

    repository.findActiveSale.mockResolvedValue({
      _id: saleId,
      name: 'Flash Sale 12.12',
      startDate: new Date('2026-12-01T00:00:00.000Z'),
      endDate: new Date('2026-12-31T23:59:59.000Z'),
      timeSlots: [9, 12, 15, 21],
      duration: 60,
      isActive: true,
      products: [],
    });

    const result = await service.getCurrentFlashSale(utcEqualVn1115);

    expect(result.data).toMatchObject({
      nextSlot: 12,
      isNextDay: false,
      products: [],
    });
  });

  it('từ chối tạo FlashSale nếu có sản phẩm trùng lặp', async () => {
    await expect(
      service.createFlashSale({
        name: 'Duplicate Test',
        startDate: '2026-12-06T00:00:00.000Z',
        endDate: '2026-12-07T00:00:00.000Z',
        timeSlots: [9],
        products: [
          { product: String(productId), flashSalePrice: 1000, flashSaleStock: 5 },
          { product: String(productId), flashSalePrice: 2000, flashSaleStock: 5 },
        ],
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
