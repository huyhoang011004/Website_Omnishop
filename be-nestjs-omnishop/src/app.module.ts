import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { MongooseModule } from '@nestjs/mongoose';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller';
import { CommonModule } from './common/common.module';
import { GuardsModule } from './common/guards/guards.module';
import { validateEnv } from './config/env.validation';
import { AccountModule } from './modules/auth-user/account/account.module';
import { AuthModule } from './modules/auth-user/auth/auth.module';
import { StudentProfileModule } from './modules/auth-user/student-profile/student-profile.module';
import { CatalogModule } from './modules/catalog/catalog.module';
import { CmsModule } from './modules/cms/cms.module';
import { FulfillmentModule } from './modules/fulfillment/fulfillment.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { SalesModule } from './modules/sales/sales.module';
import { SettingsModule } from './modules/settings/settings.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
    }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        uri: configService.getOrThrow<string>('MONGODB_CONNECTION_STRING'),
      }),
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 120,
      },
    ]),
    CommonModule,
    GuardsModule,
    SettingsModule,
    AccountModule,
    AuthModule,
    StudentProfileModule,
    CatalogModule,
    CmsModule,
    FulfillmentModule,
    SalesModule,
    AnalyticsModule,
  ],
  controllers: [AppController],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
