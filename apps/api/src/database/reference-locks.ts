import { Prisma } from '../generated/prisma/client';

interface ActiveFlag {
  isActive: boolean;
}

type LockMode = 'FOR SHARE' | 'FOR UPDATE';

/**
 * Row locks that keep "retire a model or location" and "put a vehicle on it" from interleaving:
 * vehicle writes take FOR SHARE on the model and location, retiring takes FOR UPDATE.
 */
async function lockRow(
  tx: Prisma.TransactionClient,
  table: 'bike_models' | 'locations',
  id: string,
  mode: LockMode,
): Promise<ActiveFlag | null> {
  // Table and lock mode come from the typed unions above, never from a request.
  const rows = await tx.$queryRaw<{ is_active: boolean }[]>(
    Prisma.sql`SELECT is_active FROM ${Prisma.raw(table)} WHERE id = ${id} ${Prisma.raw(mode)}`,
  );
  const row = rows[0];
  return row ? { isActive: row.is_active } : null;
}

/** Shares the model and the location a vehicle is being put on, and says whether they are in use. */
export async function shareReferences(
  tx: Prisma.TransactionClient,
  bikeModelId: string,
  locationId: string,
): Promise<{ model: ActiveFlag | null; location: ActiveFlag | null }> {
  return {
    model: await lockRow(tx, 'bike_models', bikeModelId, 'FOR SHARE'),
    location: await lockRow(tx, 'locations', locationId, 'FOR SHARE'),
  };
}

/** Locks a model or a location before it is retired. */
export function lockForRetire(
  tx: Prisma.TransactionClient,
  table: 'bike_models' | 'locations',
  id: string,
): Promise<ActiveFlag | null> {
  return lockRow(tx, table, id, 'FOR UPDATE');
}
