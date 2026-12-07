import { plainToInstance, Type } from 'class-transformer';
import { IsEnum, IsNumber, IsOptional, IsString, Min, validateSync } from 'class-validator';

export enum NodeEnvironment {
  Development = 'development',
  Production = 'production',
  Test = 'test',
}

export class EnvironmentVariables {
  @IsEnum(NodeEnvironment)
  @IsOptional()
  NODE_ENV: NodeEnvironment = NodeEnvironment.Development;

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @IsOptional()
  PORT = 5000;

  @IsString()
  @IsOptional()
  BASE_URL?: string;

  @IsString()
  @IsOptional()
  TRUST_PROXY?: string;

  @IsString()
  MONGODB_CONNECTION_STRING!: string;

  @IsString()
  ACCESS_TOKEN_SECRET!: string;

  @IsString()
  @IsOptional()
  ACCESS_TOKEN_EXPIRES_IN = '15m';

  @IsString()
  @IsOptional()
  REFRESH_TOKEN_EXPIRES_IN = '7d';

  @IsString()
  @IsOptional()
  CLIENT_URL?: string;

  @IsString()
  @IsOptional()
  ADMIN_URL?: string;

  @IsString()
  @IsOptional()
  CORS_ORIGINS?: string;

  @IsString()
  @IsOptional()
  GOOGLE_CLIENT_ID?: string;

  @IsString()
  @IsOptional()
  GMAIL_USER?: string;

  @IsString()
  @IsOptional()
  GMAIL_PASS?: string;

  @IsString()
  @IsOptional()
  GMAIL_ADMIN?: string;

  @IsString()
  @IsOptional()
  GMAIL_APP_PASSWORD?: string;

  @IsString()
  @IsOptional()
  EMAIL_FROM_NAME?: string;

  @IsString()
  @IsOptional()
  FE_SHOP_REVALIDATE_URL?: string;

  @IsString()
  @IsOptional()
  REVALIDATE_SECRET?: string;

  @IsString()
  @IsOptional()
  GHN_TOKEN?: string;

  @IsString()
  @IsOptional()
  GHN_SHOP_ID?: string;

  @IsString()
  @IsOptional()
  GHN_API_URL?: string;

  @IsString()
  @IsOptional()
  MOMO_PARTNER_CODE?: string;

  @IsString()
  @IsOptional()
  MOMO_ACCESS_KEY?: string;

  @IsString()
  @IsOptional()
  MOMO_SECRET_KEY?: string;

  @IsString()
  @IsOptional()
  MOMO_ENDPOINT?: string;

  @IsString()
  @IsOptional()
  VNPAY_TMN_CODE?: string;

  @IsString()
  @IsOptional()
  VNPAY_HASH_SECRET?: string;

  @IsString()
  @IsOptional()
  VNPAY_URL?: string;
}

export function validateEnv(config: Record<string, unknown>): EnvironmentVariables {
  const validatedConfig = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });
  const errors = validateSync(validatedConfig, { skipMissingProperties: false });

  if (errors.length > 0) {
    const messages = errors
      .map((err) => Object.values(err.constraints ?? {}).join(', '))
      .filter(Boolean);
    throw new Error(`Cấu hình biến môi trường không hợp lệ: ${messages.join('; ')}`);
  }

  return validatedConfig;
}
