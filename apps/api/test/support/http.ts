import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { PrismaPg } from '@prisma/adapter-pg';
import { randomBytes } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/database/prisma.service';
import { PrismaClient } from '../../src/generated/prisma/client';
import { configureApp } from '../../src/setup-app';

/** The CSRF header every state-changing request carries. */
export const csrf = { 'x-csrf-guard': '1' } as const;

let ipCounter = 0;

/**
 * A fresh client address (TEST-NET-3) for the X-Forwarded-For header. The api trusts the loopback proxy,
 * so the rate limiter counts each test's sign-ins on their own instead of sharing one bucket.
 */
export function clientIp(): string {
  ipCounter += 1;
  return `203.0.113.${ipCounter % 250}`;
}

/**
 * Clones the migrated template database into a new database for one test file and returns its URL.
 * CREATE DATABASE … TEMPLATE copies the schema in milliseconds; nobody stays connected to the template.
 */
async function createIsolatedDatabase(): Promise<string> {
  const templateUrl = new URL(process.env.DATABASE_URL ?? '');
  const template = process.env.E2E_TEMPLATE_DATABASE ?? templateUrl.pathname.slice(1);
  const name = `e2e_${randomBytes(6).toString('hex')}`;
  const maintenanceUrl = new URL(templateUrl);
  maintenanceUrl.pathname = '/postgres';
  const admin = new PrismaClient({
    adapter: new PrismaPg({ connectionString: maintenanceUrl.toString() }),
  });
  try {
    await admin.$executeRawUnsafe(`CREATE DATABASE "${name}" TEMPLATE "${template}"`);
  } finally {
    await admin.$disconnect();
  }
  const url = new URL(templateUrl);
  url.pathname = `/${name}`;
  return url.toString();
}

/** A provider swapped for a stand-in, e.g. the distance service, which must not call Google. */
export interface ProviderOverride {
  provide: unknown;
  useValue: unknown;
}

/**
 * Builds the app exactly as main.ts does (minus the Pino logger swap), on a database of its own.
 * `beforeInit` runs after configureApp, e.g. to mount Swagger; `overrides` replace providers.
 */
export async function createTestApp(
  beforeInit?: (app: NestExpressApplication) => void,
  overrides: readonly ProviderOverride[] = [],
): Promise<NestExpressApplication> {
  const databaseUrl = await createIsolatedDatabase();
  let builder = Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PrismaService)
    .useFactory({
      factory: (config: ConfigService) =>
        new PrismaService({
          getOrThrow: (key: string): string =>
            key === 'DATABASE_URL' ? databaseUrl : config.getOrThrow(key),
        } as ConfigService),
      inject: [ConfigService],
    });
  for (const override of overrides) {
    builder = builder.overrideProvider(override.provide).useValue(override.useValue);
  }
  const moduleRef = await builder.compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>();
  configureApp(app);
  beforeInit?.(app);
  await app.init();
  return app;
}

/** Signs in and returns an agent that keeps the auth cookies, as a browser would. */
export async function loginAgent(
  app: NestExpressApplication,
  username: string,
  password: string,
): Promise<ReturnType<typeof request.agent>> {
  const agent = request.agent(app.getHttpServer()).set('X-Forwarded-For', clientIp());
  await agent.post('/api/v1/auth/login').set(csrf).send({ username, password }).expect(200);
  return agent;
}

/** The `Set-Cookie` headers of a response as an array. */
export function setCookies(res: request.Response): string[] {
  const header = res.headers['set-cookie'] as unknown;
  if (Array.isArray(header)) return header.map(String);
  return typeof header === 'string' ? [header] : [];
}

/** Value of one cookie from `Set-Cookie` headers. */
export function cookieValue(cookies: string[], name: string): string | undefined {
  const line = cookies.find((c) => c.startsWith(`${name}=`));
  return line?.slice(name.length + 1).split(';')[0];
}
