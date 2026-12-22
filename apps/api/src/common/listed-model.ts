import type { Prisma } from '../generated/prisma/client';

/** A model on the site: in use, with at least one bike in use. */
export const LISTED_MODEL = {
  isActive: true,
  vehicles: { some: { isActive: true } },
} as const satisfies Prisma.BikeModelWhereInput;
