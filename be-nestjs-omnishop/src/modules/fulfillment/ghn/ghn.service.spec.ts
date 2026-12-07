import { jest } from '@jest/globals';
import { InternalServerErrorException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { GhnService as GhnServiceType } from './ghn.service';

jest.unstable_mockModule('@nestjs/config', () => ({
  ConfigService: class ConfigService {},
}));

let GhnServiceCtor: typeof GhnServiceType;

beforeAll(async () => {
  ({ GhnService: GhnServiceCtor } = await import('./ghn.service'));
});

describe('GhnService', () => {
  let service: GhnServiceType;
  let configService: {
    get: jest.Mock<(key: string) => string | undefined>;
  };
  let fetchMock: jest.Mock<typeof fetch>;
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    configService = {
      get: jest.fn<(key: string) => string | undefined>((key: string) => {
        if (key === 'GHN_API_URL') return 'https://ghn.test/public-api';
        if (key === 'GHN_TOKEN') return 'test-token';
        if (key === 'GHN_SHOP_ID') return '123456';
        return undefined;
      }),
    };

    fetchMock = jest.fn<typeof fetch>();
    globalThis.fetch = fetchMock;

    service = new GhnServiceCtor(configService as unknown as ConfigService);
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  const mockJsonResponse = (body: unknown): Response =>
    ({
      ok: true,
      status: 200,
      text: async () => JSON.stringify(body),
      json: async () => body,
    }) as unknown as Response;

  it('getShippingFee fetches available services then calculates fee with AbortSignal timeout', async () => {
    fetchMock
      .mockResolvedValueOnce(
        mockJsonResponse({
          code: 200,
          data: [
            { service_id: 53320, service_type_id: 2, short_name: 'Chuyển phát thương mại' },
            { service_id: 53321, service_type_id: 3, short_name: 'Hàng nặng' },
          ],
        }),
      )
      .mockResolvedValueOnce(
        mockJsonResponse({
          code: 200,
          data: { total: 35000, leadtime: 1700000000 },
        }),
      );

    const result = await service.getShippingFee({
      fromDistrictId: 1485,
      toDistrictId: 1442,
      toWardCode: '21211',
      weight: 500,
      serviceType: 2,
      insuredValue: 1000000,
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [firstUrl, firstOptions] = fetchMock.mock.calls[0];
    expect(firstUrl).toContain('/shipping-order/available-services?shop_id=123456');
    expect(firstOptions?.headers).toEqual({
      'Content-Type': 'application/json',
      Token: 'test-token',
      ShopId: '123456',
    });
    expect(firstOptions?.signal).toBeInstanceOf(AbortSignal);

    expect(result).toEqual({
      fee: 35000,
      serviceId: 53320,
      serviceName: 'Chuyển phát thương mại',
      estimatedDeliveryTime: new Date(1700000000 * 1000).toISOString(),
    });
  });

  it('getShippingFee throws when no available services exist', async () => {
    fetchMock.mockResolvedValueOnce(mockJsonResponse({ code: 200, data: [] }));

    await expect(
      service.getShippingFee({
        fromDistrictId: 1485,
        toDistrictId: 1442,
        toWardCode: '21211',
      }),
    ).rejects.toThrow(InternalServerErrorException);
  });

  it('getProvinces maps PascalCase and snake_case fields', async () => {
    fetchMock.mockResolvedValueOnce(
      mockJsonResponse({
        code: 200,
        data: [
          { ProvinceID: 201, ProvinceName: 'Hà Nội' },
          { province_id: 202, province_name: 'Hồ Chí Minh' },
        ],
      }),
    );

    const provinces = await service.getProvinces();

    expect(provinces).toEqual([
      { provinceId: 201, provinceName: 'Hà Nội' },
      { provinceId: 202, provinceName: 'Hồ Chí Minh' },
    ]);
  });

  it('getDistricts sends POST request with province_id', async () => {
    fetchMock.mockResolvedValueOnce(
      mockJsonResponse({
        code: 200,
        data: [{ DistrictID: 1485, DistrictName: 'Quận Cầu Giấy', ProvinceID: 201, Type: 1 }],
      }),
    );

    const districts = await service.getDistricts(201);

    expect(fetchMock).toHaveBeenCalledWith(
      'https://ghn.test/public-api/master-data/district',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ province_id: 201 }),
      }),
    );
    expect(districts).toEqual([
      {
        districtId: 1485,
        districtName: 'Quận Cầu Giấy',
        provinceId: 201,
        type: 1,
      },
    ]);
  });

  it('getWards sends POST request with district_id', async () => {
    fetchMock.mockResolvedValueOnce(
      mockJsonResponse({
        code: 200,
        data: [{ WardCode: '1A0101', WardName: 'Phường Dịch Vọng', DistrictID: 1485 }],
      }),
    );

    const wards = await service.getWards(1485);

    expect(fetchMock).toHaveBeenCalledWith(
      'https://ghn.test/public-api/master-data/ward?district_id=1485',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ district_id: 1485 }),
      }),
    );
    expect(wards).toEqual([
      { wardCode: '1A0101', wardName: 'Phường Dịch Vọng', districtId: 1485 },
    ]);
  });

  it('getShippingOrderInfo fetches order detail by orderCode', async () => {
    fetchMock.mockResolvedValueOnce(
      mockJsonResponse({
        code: 200,
        data: { order_code: 'GHN123', status: 'delivering' },
      }),
    );

    const info = await service.getShippingOrderInfo('GHN123');

    expect(fetchMock).toHaveBeenCalledWith(
      'https://ghn.test/public-api/v2/shipping-order/detail?order_code=GHN123',
      expect.objectContaining({ method: 'GET' }),
    );
    expect(info).toEqual({ order_code: 'GHN123', status: 'delivering' });
  });
});
