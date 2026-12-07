import { jest } from '@jest/globals';
import type { ConfigService } from '@nestjs/config';
import type { RevalidateService as RevalidateServiceType } from './revalidate.service';

jest.unstable_mockModule('@nestjs/config', () => ({
  ConfigService: class ConfigService {},
}));

let RevalidateServiceCtor: typeof RevalidateServiceType;

beforeAll(async () => {
  ({ RevalidateService: RevalidateServiceCtor } = await import('./revalidate.service'));
});

describe('RevalidateService', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  function createService(envMap: Record<string, string | undefined>): RevalidateServiceType {
    const configService = {
      get: jest.fn((key: string) => envMap[key]),
    } as unknown as ConfigService;
    return new RevalidateServiceCtor(configService);
  }

  it('gửi POST với header x-revalidate-secret và AbortSignal khi có FE_SHOP_REVALIDATE_URL', async () => {
    const fetchSpy = jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200 } as Response);

    const service = createService({
      FE_SHOP_REVALIDATE_URL: 'http://localhost:3000/api/revalidate',
      REVALIDATE_SECRET: 'super-secret',
    });

    await service.revalidate({ tags: ['products'], paths: ['/'] });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe('http://localhost:3000/api/revalidate');
    expect(init?.method).toBe('POST');
    expect(init?.headers).toEqual({
      'Content-Type': 'application/json',
      'x-revalidate-secret': 'super-secret',
    });
    expect(init?.signal).toBeDefined();
  });

  it('không ném lỗi khi Next.js offline (fetch reject)', async () => {
    jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('ECONNREFUSED'));

    const service = createService({
      FE_SHOP_REVALIDATE_URL: 'http://localhost:3000/api/revalidate',
    });

    await expect(service.revalidate({ tags: ['banners'] })).resolves.toBeUndefined();
  });

  it('không ném lỗi khi Next.js trả về HTTP 500', async () => {
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: false, status: 500 } as Response);

    const service = createService({
      CLIENT_URL: 'http://localhost:3000',
    });

    await expect(service.revalidate({ paths: ['/tin-tuc'] })).resolves.toBeUndefined();
  });

  it('bỏ qua fetch khi không cấu hình FE_SHOP_REVALIDATE_URL và CLIENT_URL', async () => {
    const fetchSpy = jest.spyOn(globalThis, 'fetch');
    const service = createService({});

    await service.revalidate({ tags: ['categories'] });

    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
