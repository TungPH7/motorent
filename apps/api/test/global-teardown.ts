import { StartedPostgreSqlContainer } from '@testcontainers/postgresql';

/** Stops the throw-away Postgres after the e2e run (Ryuk cleans up too if this step is skipped). */
export default async function globalTeardown(): Promise<void> {
  const container = (globalThis as Record<string, unknown>).__PG_CONTAINER__ as
    StartedPostgreSqlContainer | undefined;
  await container?.stop();
}
