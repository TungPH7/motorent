import { VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import { configureSecurity } from './setup-security';

/** Every versioned route lives under `/api/v1/...`; the health probes stay at the root. */
export const GLOBAL_PREFIX = 'api';

/**
 * The largest JSON body A3 reads. Express stops at 100 KB, too little for an article: 300 000
 * characters of CJK text weigh about 900 KB in UTF-8.
 */
export const JSON_BODY_LIMIT_BYTES = 1024 * 1024;

/**
 * App-level setup shared by main.ts and the e2e tests. Middleware, prefix and versioning sit outside
 * the module graph, so both places must apply them for the tests to see production behaviour.
 * Request bodies are validated per route with `ZodValidationPipe` and the schemas of @motorent/contracts.
 */
export function configureApp(app: NestExpressApplication): void {
  // Replaces the default JSON parser, which Nest would otherwise add with the 100 KB limit.
  app.useBodyParser('json', { limit: JSON_BODY_LIMIT_BYTES });
  const config = app.get(ConfigService);
  // Believe X-Forwarded-For only from these proxies (Caddy on the private Docker network),
  // so the rate limiter sees the client IP and not the proxy's.
  app.set('trust proxy', config.get<string[]>('app.trustProxy', ['loopback', 'uniquelocal']));
  configureSecurity(app);
  app.use(cookieParser());
  app.setGlobalPrefix(GLOBAL_PREFIX, { exclude: ['health', 'health/ready'] });
  app.enableVersioning({ type: VersioningType.URI });
}
