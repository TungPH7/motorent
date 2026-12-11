import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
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

/** Builds the app exactly as main.ts does (minus Swagger and the Pino logger swap). */
export async function createTestApp(): Promise<NestExpressApplication> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>();
  configureApp(app);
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
