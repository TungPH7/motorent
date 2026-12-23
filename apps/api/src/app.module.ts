import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { ClockModule } from './common/clock/clock.module';
import { AlertsModule } from './modules/alerts/alerts.module';
import { CashModule } from './modules/cash/cash.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { CsrfHeaderGuard } from './common/guards/csrf-header.guard';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { appConfig } from './config/app.config';
import { validateEnv } from './config/env.validation';
import { PrismaModule } from './database/prisma.module';
import { HealthModule } from './health/health.module';
import { ArticlesModule } from './modules/articles/articles.module';
import { ApiTokensModule } from './modules/api-tokens/api-tokens.module';
import { AuditModule } from './modules/audit/audit.module';
import { AuthModule } from './modules/auth/auth.module';
import {
  DEFAULT_LOGIN_THROTTLE_LIMIT,
  isLoginRateLimited,
  LOGIN_THROTTLE_TTL_MS,
  LOGIN_THROTTLER,
} from './modules/auth/login-throttle';
import { CaslModule } from './modules/authz/casl.module';
import { CustomersModule } from './modules/customers/customers.module';
import { ContractsModule } from './modules/contracts/contracts.module';
import { PhotosModule } from './modules/photos/photos.module';
import { DeliveryModule } from './modules/delivery/delivery.module';
import { FeeItemsModule } from './modules/fee-items/fee-items.module';
import { FleetModule } from './modules/fleet/fleet.module';
import { HoldsModule } from './modules/holds/holds.module';
import { LocationsModule } from './modules/locations/locations.module';
import { LookupModule } from './modules/lookup/lookup.module';
import { PoliciesGuard } from './modules/authz/policies.guard';
import { RevenueModule } from './modules/revenue/revenue.module';
import { SettingsModule } from './modules/settings/settings.module';
import { PublicSiteModule } from './modules/public-site/public-site.module';
import { TodayModule } from './modules/today/today.module';
import { UsersModule } from './modules/users/users.module';
import { LoggingModule } from './observability/logging.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validate: validateEnv,
      load: [appConfig],
    }),
    // Rate limits, in memory (one api replica): every route, and sign-in on its own.
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        throttlers: [
          {
            ttl: config.get<number>('app.throttleTtl', 60_000),
            limit: config.get<number>('app.throttleLimit', 100),
          },
          {
            name: LOGIN_THROTTLER,
            ttl: LOGIN_THROTTLE_TTL_MS,
            limit: config.get<number>('app.loginThrottleLimit', DEFAULT_LOGIN_THROTTLE_LIMIT),
            skipIf: (context) => !isLoginRateLimited(context),
          },
        ],
      }),
    }),
    LoggingModule,
    PrismaModule,
    ClockModule,
    HealthModule,
    CaslModule,
    AuditModule,
    AuthModule,
    UsersModule,
    ApiTokensModule,
    LocationsModule,
    FeeItemsModule,
    SettingsModule,
    PublicSiteModule,
    FleetModule,
    CustomersModule,
    ContractsModule,
    PhotosModule,
    HoldsModule,
    DeliveryModule,
    TodayModule,
    CashModule,
    AlertsModule,
    RevenueModule,
    LookupModule,
    ArticlesModule,
  ],
  providers: [
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    // Rate limit first: stop brute force before any token check or argon2 work.
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    // CSRF header before authentication: a forged cross-site request stops here.
    { provide: APP_GUARD, useClass: CsrfHeaderGuard },
    // Deny by default: every route needs a live session unless marked @Public().
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    // Authorisation last: @CheckPolicies against the CASL ability of the signed-in user.
    { provide: APP_GUARD, useClass: PoliciesGuard },
  ],
})
export class AppModule {}
