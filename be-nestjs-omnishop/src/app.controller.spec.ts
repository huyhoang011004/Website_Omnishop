import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { TransformResponseInterceptor } from './common/interceptors/transform-response.interceptor';

describe('AppController & HTTP Pipeline Smoke Test', () => {
  let app: INestApplication;
  let baseUrl: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [AppController],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    app.useGlobalFilters(new AllExceptionsFilter());
    app.useGlobalInterceptors(new TransformResponseInterceptor());

    await app.listen(0);
    baseUrl = await app.getUrl();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/v1 trả 200 với envelope không bọc đôi', async () => {
    const res = await fetch(`${baseUrl}/api/v1`);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { success: boolean; message: string; data?: unknown };
    expect(body.success).toBe(true);
    expect(body.data).toBeUndefined();
  });

  it('GET /api/v1/health trả 200 healthy', async () => {
    const res = await fetch(`${baseUrl}/api/v1/health`);
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      success: boolean;
      message: string;
      data: { status: string };
    };
    expect(body).toEqual({
      success: true,
      message: 'OK',
      data: { status: 'healthy' },
    });
  });
});
