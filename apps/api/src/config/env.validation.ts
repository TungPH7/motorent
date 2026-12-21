import { plainToInstance, Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsString,
  IsUrl,
  Matches,
  Max,
  Min,
  MinLength,
  validateSync,
  ValidateIf,
} from 'class-validator';
import { DURATION_PATTERN } from '../common/lib/duration';
import { DEFAULT_LOGIN_THROTTLE_LIMIT } from '../modules/auth/login-throttle';

/** Valid values of NODE_ENV. */
export enum NodeEnv {
  Development = 'development',
  Test = 'test',
  Production = 'production',
}

/** Pino log levels. */
export enum LogLevel {
  Fatal = 'fatal',
  Error = 'error',
  Warn = 'warn',
  Info = 'info',
  Debug = 'debug',
  Trace = 'trace',
  Silent = 'silent',
}

/** Minimum length of the HMAC secret of access tokens (256 bits as text). */
export const JWT_SECRET_MIN_LENGTH = 32;

/**
 * "true"/"false" from the environment as a boolean. Reads the raw value (`obj[key]`): implicit conversion
 * would already have turned the string "false" into `true`. Anything else is left for the validator to reject.
 */
const toBoolean = ({ obj, key }: { obj: Record<string, unknown>; key: string }): unknown => {
  const raw = obj[key];
  if (raw === 'true' || raw === true) return true;
  if (raw === 'false' || raw === false) return false;
  return raw;
};

/**
 * Environment variables (single source of truth).
 * Fields with a default are optional; fields without one (DATABASE_URL, JWT_ACCESS_SECRET, the S3
 * buckets) fail the boot when missing.
 */
export class EnvironmentVariables {
  @IsEnum(NodeEnv)
  NODE_ENV: NodeEnv = NodeEnv.Development;

  @IsInt()
  @Min(0)
  @Max(65535)
  PORT: number = 3000;

  @IsString()
  @IsNotEmpty()
  DATABASE_URL: string;

  @IsEnum(LogLevel)
  LOG_LEVEL: LogLevel = LogLevel.Info;

  @IsString()
  @MinLength(JWT_SECRET_MIN_LENGTH)
  JWT_ACCESS_SECRET: string;

  /** Lifetime of an access token and its cookie, e.g. "15m". */
  @Matches(DURATION_PATTERN)
  JWT_ACCESS_EXPIRES_IN: string = '15m';

  /** A session stays valid this many days after its last refresh. */
  @IsInt()
  @Min(1)
  @Max(90)
  SESSION_TTL_DAYS: number = 30;

  /** Seconds an already rotated refresh token is still accepted (parallel tabs). */
  @IsInt()
  @Min(0)
  @Max(120)
  REFRESH_GRACE_SECONDS: number = 30;

  /** Secure flag of the auth cookies; false only for plain-http local runs. */
  @Transform(toBoolean)
  @IsBoolean()
  COOKIE_SECURE: boolean = true;

  /** Express "trust proxy" value, comma separated (e.g. "loopback,uniquelocal"). */
  @IsString()
  TRUST_PROXY: string = 'loopback,uniquelocal';

  /** Rate limit: window (ms) and maximum requests per IP in that window. */
  @IsInt()
  @Min(1)
  THROTTLE_TTL: number = 60_000;

  @IsInt()
  @Min(1)
  THROTTLE_LIMIT: number = 100;

  /** Sign-in attempts per IP per minute; keep the default in production. */
  @IsInt()
  @Min(1)
  @Max(100)
  LOGIN_THROTTLE_LIMIT: number = DEFAULT_LOGIN_THROTTLE_LIMIT;

  /** Google Routes API key for delivery distances; empty: staff type the distance in. */
  @IsString()
  GOOGLE_ROUTES_API_KEY: string = '';

  /** Daily exchange rates (ExchangeRate-API's open endpoint, base VND); empty: VND alone. */
  @IsString()
  EXCHANGE_RATES_URL: string = '';

  /** Address of the public site, for article preview links; empty: previews answer 503. */
  @ValidateIf((env: EnvironmentVariables) => env.SITE_URL !== '')
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true, require_tld: false })
  SITE_URL: string = '';

  /** Region of the two photo buckets (Singapore). */
  @IsString()
  @IsNotEmpty()
  S3_REGION: string = 'ap-southeast-1';

  /** Where the api reaches S3; empty in production (AWS), the S3Mock service on a dev machine. */
  @IsString()
  S3_ENDPOINT: string = '';

  /** Host the browser opens signed links on; empty: the same as S3_ENDPOINT. */
  @IsString()
  S3_BROWSER_ENDPOINT: string = '';

  /** Path-style addresses (bucket in the path), needed by S3Mock. */
  @Transform(toBoolean)
  @IsBoolean()
  S3_FORCE_PATH_STYLE: boolean = false;

  /** Photos of documents, contracts and bike condition: never public (§6.8). */
  @IsString()
  @IsNotEmpty()
  S3_PRIVATE_BUCKET: string;

  /** Photos of bike models, read by the public site. */
  @IsString()
  @IsNotEmpty()
  S3_PUBLIC_BUCKET: string;

  /** Public address of the public bucket, e.g. https://<bucket>.s3.ap-southeast-1.amazonaws.com. */
  @IsString()
  @IsNotEmpty()
  S3_PUBLIC_BASE_URL: string;
}

/**
 * Validates the environment at boot (fail fast): a missing or wrong value throws and the app does not start.
 * Used by `ConfigModule.forRoot({ validate: validateEnv })`.
 */
export function validateEnv(config: Record<string, unknown>): EnvironmentVariables {
  const validated = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });

  const errors = validateSync(validated, { skipMissingProperties: false });

  if (errors.length > 0) {
    const details = errors
      .map((e) => `  - ${e.property}: ${Object.values(e.constraints ?? {}).join(', ')}`)
      .join('\n');
    throw new Error(`Invalid environment variables:\n${details}`);
  }

  return validated;
}
