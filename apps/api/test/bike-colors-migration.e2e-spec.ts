import { randomBytes } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { Client } from 'pg';

/**
 * Turning the typed colours into the fixed list, on rows written before it: a database migrated up to
 * the migration before, filled with old text, then given this one, as `migrate deploy` would.
 */
const MIGRATIONS = join(__dirname, '..', 'prisma', 'migrations');
const TARGET = '20261229100000_bike_colors_and_years';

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

/** A database as it was before the colours became a list, with one vehicle per colour text. */
async function databaseWithColors(colors: readonly string[]): Promise<string> {
  const name = `migration_${randomBytes(6).toString('hex')}`;
  await run('postgres', (client) => client.query(`CREATE DATABASE "${name}"`));
  await run(name, async (client) => {
    const earlier = readdirSync(MIGRATIONS)
      .filter((entry) => statSync(join(MIGRATIONS, entry)).isDirectory() && entry < TARGET)
      .sort();
    for (const migration of earlier) await client.query(sqlOf(migration));
    // Only the vehicle rows matter here: no model or location behind them.
    await client.query('SET session_replication_role = replica');
    for (const [index, color] of colors.entries()) {
      await client.query(
        `INSERT INTO vehicles (id, plate, plate_key, bike_model_id, location_id, color,
           purchased_on, purchase_condition, odometer_km, updated_at)
         VALUES ($1, $1, $1, 'model', 'location', $2, '2026-01-01', 'NEW', 0, now())`,
        [`v${String(index).padStart(3, '0')}`, color],
      );
    }
  });
  return name;
}

const rowsOf = (database: string) =>
  run(database, async (client) => {
    const result = await client.query<{ color: string; model_year: number | null }>(
      'SELECT * FROM vehicles ORDER BY id',
    );
    return result.rows;
  });

/** Old text in the shop's words and in English, and the code each becomes. */
const KNOWN: readonly (readonly [string, string])[] = [
  ['Đỏ', 'RED'],
  ['  ĐỎ  ', 'RED'],
  ['trắng', 'WHITE'],
  ['Xanh xám', 'GREY_BLUE'],
  ['red', 'RED'],
  ['Đen', 'BLACK'],
  ['Xám', 'GREY'],
  ['Bạc', 'SILVER'],
  ['Xanh', 'BLUE'],
  ['Xanh dương', 'BLUE'],
  ['Xanh  lá', 'GREEN'],
  ['Xanh lá cây', 'GREEN'],
  ['Vàng', 'YELLOW'],
  ['Cam', 'ORANGE'],
  ['Nâu', 'BROWN'],
  ['Hồng', 'PINK'],
  ['Kem', 'CREAM'],
  // Typed with combining marks, as some phones and Macs do.
  ['Đỏ'.normalize('NFD'), 'RED'],
  ['White', 'WHITE'],
  ['Black', 'BLACK'],
  ['Gray', 'GREY'],
  ['Silver', 'SILVER'],
  ['Blue', 'BLUE'],
  ['Grey blue', 'GREY_BLUE'],
  ['GREY_BLUE', 'GREY_BLUE'],
  ['Green', 'GREEN'],
  ['Yellow', 'YELLOW'],
  ['Orange', 'ORANGE'],
  ['Brown', 'BROWN'],
  ['Pink', 'PINK'],
  ['Cream', 'CREAM'],
];

describe('migration: fixed bike colours and model years', () => {
  it('turns the old text into colour codes and adds an empty model year', async () => {
    const database = await databaseWithColors(KNOWN.map(([text]) => text));
    await run(database, (client) => client.query(sqlOf(TARGET)));
    const rows = await rowsOf(database);
    expect(rows.map((row) => row.color)).toEqual(KNOWN.map(([, code]) => code));
    expect(rows.every((row) => row.model_year === null)).toBe(true);
  });

  it('stops on text it does not know, naming it, and changes nothing', async () => {
    const database = await databaseWithColors(['Đỏ', 'Tím than', 'đỏ đen']);
    const migrate = run(database, (client) => client.query(sqlOf(TARGET)));
    await expect(migrate).rejects.toThrow(/'Tím than'.*'đỏ đen'|'đỏ đen'.*'Tím than'/);
    const rows = await rowsOf(database);
    expect(rows.map((row) => row.color)).toEqual(['Đỏ', 'Tím than', 'đỏ đen']);
    expect(rows[0]).not.toHaveProperty('model_year');
  });
});
