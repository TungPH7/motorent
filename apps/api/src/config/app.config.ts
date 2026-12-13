import { registerAs } from '@nestjs/config';
import { DEFAULT_LOGIN_THROTTLE_LIMIT } from '../modules/auth/login-throttle';

/** Typed "app" config namespace. Values were validated by validateEnv at boot. */
export interface AppConfig {
  nodeEnv: string;
  port: number;
  jwtAccessExpiresIn: string;
  sessionTtlDays: number;
  refreshGraceSeconds: number;
  cookieSecure: boolean;
  trustProxy: string[];
  throttleTtl: number;
  throttleLimit: number;
  loginThrottleLimit: number;
  /** Empty when the shop has no Google Routes key yet. */
  googleRoutesApiKey: string;
  exchangeRatesUrl: string;
}

/**
 * The "app" namespace. Read it with `configService.get<AppConfig['port']>('app.port')`
 * or `@Inject(appConfig.KEY) cfg: ConfigType<typeof appConfig>`.
 */
export const appConfig = registerAs('app', (): AppConfig => ({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 3000),
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? '15m',
  sessionTtlDays: Number(process.env.SESSION_TTL_DAYS ?? 30),
  refreshGraceSeconds: Number(process.env.REFRESH_GRACE_SECONDS ?? 30),
  cookieSecure: (process.env.COOKIE_SECURE ?? 'true') !== 'false',
  trustProxy: (process.env.TRUST_PROXY ?? 'loopback,uniquelocal')
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part.length > 0),
  throttleTtl: Number(process.env.THROTTLE_TTL ?? 60_000),
  throttleLimit: Number(process.env.THROTTLE_LIMIT ?? 100),
  loginThrottleLimit: Number(process.env.LOGIN_THROTTLE_LIMIT ?? DEFAULT_LOGIN_THROTTLE_LIMIT),
  googleRoutesApiKey: process.env.GOOGLE_ROUTES_API_KEY ?? '',
  exchangeRatesUrl: process.env.EXCHANGE_RATES_URL ?? '',
}));
