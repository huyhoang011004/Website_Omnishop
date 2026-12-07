import { ForbiddenException, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import * as path from 'path';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { TransformResponseInterceptor } from './common/interceptors/transform-response.interceptor';

function buildCorsWhitelist(configService: ConfigService): string[] {
  const rawOrigins = [
    configService.get<string>('CORS_ORIGINS'),
    configService.get<string>('CLIENT_URL'),
    configService.get<string>('ADMIN_URL'),
    'http://localhost:3000',
    'http://localhost:5173',
  ]
    .filter((value): value is string => Boolean(value))
    .flatMap((value) => value.split(','))
    .map((origin) => origin.trim())
    .filter(Boolean);

  return Array.from(new Set(rawOrigins));
}

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const configService = app.get(ConfigService);

  const trustProxy =
    configService.get<string>('TRUST_PROXY') === 'true' ||
    configService.get<string>('NODE_ENV') === 'production';
  if (trustProxy) {
    app.set('trust proxy', 1);
  }

  app.setGlobalPrefix('api/v1');

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  const whitelist = buildCorsWhitelist(configService);
  app.enableCors({
    origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      if (!origin || whitelist.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new ForbiddenException(`Origin ${origin} không nằm trong danh sách CORS cho phép`));
    },
    credentials: true,
  });

  app.use(cookieParser());

  app.useStaticAssets(path.join(process.cwd(), 'uploads'), {
    prefix: '/uploads/',
  });
  app.useStaticAssets(path.join(process.cwd(), 'uploads', 'banners'), {
    prefix: '/banners/',
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(new TransformResponseInterceptor());

  const port = configService.get<number>('PORT') ?? 5000;
  await app.listen(port);
}

void bootstrap();
