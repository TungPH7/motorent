import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { ClockModule } from './common/clock/clock.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { CsrfHeaderGuard } from './common/guards/csrf-header.guard';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { appConfig } from './config/app.config';
import { validateEnv } from './config/env.validation';
import { PrismaModule } from './database/prisma.module';
import { HealthModule } from './health/health.module';
import { AuditModule } from './modules/audit/audit.module';
import { AuthModule } from './modules/auth/auth.module';
import { CaslModule } from './modules/authz/casl.module';
import { PoliciesGuard } from './modules/authz/policies.guard';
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
    // Global rate limit, in memory (one api replica).
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        throttlers: [
          {
            ttl: config.get<number>('app.throttleTtl', 60_000),
            limit: config.get<number>('app.throttleLimit', 100),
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
