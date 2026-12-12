import { execSync } from 'node:child_process';
import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql';

/**
 * Jest globalSetup: runs once before every e2e suite.
 * Starts a throwaway Postgres (Testcontainers) and migrates its default database, which then serves
 * as the template each test file clones into a database of its own (see test/support/http.ts):
 * files run in parallel and never see each other's rows.
 * Ryuk (the Testcontainers reaper) removes the container when the test process ends.
 */
export default async function globalSetup(): Promise<void> {
  const container: StartedPostgreSqlContainer = await new PostgreSqlContainer(
    'postgres:17-alpine',
  ).start();
  const templateUrl = container.getConnectionUri();

  // prisma.config.ts reads process.env.DATABASE_URL (dotenv never overrides a set variable).
  execSync('pnpm exec prisma migrate deploy', {
    env: { ...process.env, DATABASE_URL: templateUrl },
    stdio: 'inherit',
  });

  // Workers fork after this and inherit the env.
  process.env.DATABASE_URL = templateUrl;
  process.env.E2E_TEMPLATE_DATABASE = container.getDatabase();
  // Test-only values, so the e2e run needs no .env (git-ignored, absent in CI).
  process.env.JWT_ACCESS_SECRET ??= 'e2e-access-secret-0123456789abcdef0123';
  process.env.COOKIE_SECURE ??= 'false';
  // Buckets for booting the app; suites that store photos point S3 at their own S3Mock.
  process.env.S3_PRIVATE_BUCKET ??= 'motorent-private-test';
  process.env.S3_PUBLIC_BUCKET ??= 'motorent-public-test';
  process.env.S3_PUBLIC_BASE_URL ??= 'http://127.0.0.1:9090/motorent-public-test';
  (globalThis as Record<string, unknown>).__PG_CONTAINER__ = container;
}
