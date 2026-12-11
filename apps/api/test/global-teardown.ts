import { StartedPostgreSqlContainer } from '@testcontainers/postgresql';

/** Dừng Postgres ephemeral sau khi toàn bộ e2e xong (Ryuk cũng dọn nếu bước này lỡ trượt). */
export default async function globalTeardown(): Promise<void> {
  const container = (globalThis as Record<string, unknown>).__PG_CONTAINER__ as
    StartedPostgreSqlContainer | undefined;
  await container?.stop();
}
