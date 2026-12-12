import {
  Prisma,
  type ContractStatus,
  type HoldStatus,
  type TechnicalStatus,
} from '../generated/prisma/client';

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

/**
 * Locks a vehicle before a hold is put on it, so two members of staff holding the same bike at once
 * are checked one after the other and the second sees the first's hold.
 */
export async function lockVehicle(
  tx: Prisma.TransactionClient,
  vehicleId: string,
): Promise<{
  isActive: boolean;
  technicalStatus: TechnicalStatus;
  locationId: string;
  odometerKm: number;
} | null> {
  const rows = await tx.$queryRaw<
    {
      is_active: boolean;
      technical_status: TechnicalStatus;
      location_id: string;
      odometer_km: number;
    }[]
  >(
    Prisma.sql`SELECT is_active, technical_status, location_id, odometer_km FROM vehicles WHERE id = ${vehicleId} FOR UPDATE`,
  );
  const row = rows[0];
  return row
    ? {
        isActive: row.is_active,
        technicalStatus: row.technical_status,
        locationId: row.location_id,
        odometerKm: row.odometer_km,
      }
    : null;
}

/** Locks a hold before it changes, so an edit and a cancel never interleave. */
export async function lockHold(
  tx: Prisma.TransactionClient,
  holdId: string,
): Promise<{ status: HoldStatus } | null> {
  const rows = await tx.$queryRaw<{ status: HoldStatus }[]>(
    Prisma.sql`SELECT status FROM holds WHERE id = ${holdId} FOR UPDATE`,
  );
  const row = rows[0];
  return row ? { status: row.status } : null;
}

/**
 * Locks a contract before an addendum or its return, so two of them never interleave. Taken before
 * any bike lock: nothing locks a bike and then a contract, so the order never deadlocks.
 */
export async function lockContract(
  tx: Prisma.TransactionClient,
  contractId: string,
): Promise<{ status: ContractStatus } | null> {
  const rows = await tx.$queryRaw<{ status: ContractStatus }[]>(
    Prisma.sql`SELECT status FROM contracts WHERE id = ${contractId} FOR UPDATE`,
  );
  const row = rows[0];
  return row ? { status: row.status } : null;
}
