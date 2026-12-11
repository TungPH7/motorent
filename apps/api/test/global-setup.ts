import { execSync } from 'node:child_process';
import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql';

/**
 * Jest globalSetup: runs once before every e2e suite.
 * Starts a throwaway Postgres (Testcontainers), applies the migrations and sets DATABASE_URL,
 * so the e2e tests never depend on the docker-compose database. Workers fork after this and inherit the env.
 * Ryuk (the Testcontainers reaper) removes the container when the test process ends.
 */
export default async function globalSetup(): Promise<void> {
  const container: StartedPostgreSqlContainer = await new PostgreSqlContainer(
    'postgres:17-alpine',
  ).start();
  const url = container.getConnectionUri();

  // prisma.config.ts reads process.env.DATABASE_URL (dotenv never overrides a set variable).
  execSync('pnpm exec prisma migrate deploy', {
    env: { ...process.env, DATABASE_URL: url },
    stdio: 'inherit',
  });

  process.env.DATABASE_URL = url;
  // Test-only values, so the e2e run needs no .env (git-ignored, absent in CI).
  process.env.JWT_ACCESS_SECRET ??= 'e2e-access-secret-0123456789abcdef0123';
  process.env.COOKIE_SECURE ??= 'false';
  (globalThis as Record<string, unknown>).__PG_CONTAINER__ = container;
}
