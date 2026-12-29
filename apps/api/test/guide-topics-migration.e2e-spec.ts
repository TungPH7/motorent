import { randomBytes } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { Client } from 'pg';

/**
 * The guides already on the web are all road trips: a database migrated up to the migration before,
 * holding one article of each kind, then given this one, as `migrate deploy` would.
 */
const MIGRATIONS = join(__dirname, '..', 'prisma', 'migrations');
const TARGET = '20261229120000_guide_topics';

const sqlOf = (name: string) => readFileSync(join(MIGRATIONS, name, 'migration.sql'), 'utf8');

function urlOf(database: string): string {
  const url = new URL(process.env.DATABASE_URL ?? '');
  url.pathname = `/${database}`;
  return url.toString();
}

async function run<T>(database: string, work: (client: Client) => Promise<T>): Promise<T> {
  const client = new Client({ connectionString: urlOf(database) });
  await client.connect();
  try {
    return await work(client);
  } finally {
    await client.end();
  }
}

describe('migration: topics and authors of guides', () => {
  it('files every guide under road trips, leaves the rest without a topic, names no one', async () => {
    const database = `migration_${randomBytes(6).toString('hex')}`;
    await run('postgres', (client) => client.query(`CREATE DATABASE "${database}"`));
    const rows = await run(database, async (client) => {
      const earlier = readdirSync(MIGRATIONS)
        .filter((entry) => statSync(join(MIGRATIONS, entry)).isDirectory() && entry < TARGET)
        .sort();
      for (const migration of earlier) await client.query(sqlOf(migration));
      // Only the article rows matter here: no user or model behind them.
      await client.query('SET session_replication_role = replica');
      await client.query(
        `INSERT INTO articles (id, kind, page, model_id, created_by_id, updated_at) VALUES
           ('a', 'GUIDE', NULL, NULL, 'user', now()),
           ('b', 'GUIDE', NULL, NULL, 'user', now()),
           ('c', 'PAGE', 'ABOUT', NULL, 'user', now()),
           ('d', 'MODEL', NULL, 'model', 'user', now())`,
      );
      await client.query(sqlOf(TARGET));
      const result = await client.query<{ topic: string | null; author_name: string }>(
        'SELECT topic, author_name FROM articles ORDER BY id',
      );
      return result.rows;
    });
    expect(rows.map((row) => row.topic)).toEqual(['ROAD_TRIPS', 'ROAD_TRIPS', null, null]);
    expect(rows.map((row) => row.author_name)).toEqual(['', '', '', '']);
  });
});
