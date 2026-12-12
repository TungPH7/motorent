import { z } from 'zod';
import { contractSchema } from './contracts.js';
import { timestampSchema } from './dates.js';
import { entityIdSchema } from './ids.js';

export const PLATE_QUERY_MAX_LENGTH = 20;

/** A traffic fine names a plate and a moment: which rental was it (§6.3.4)? */
export const fineLookupQuerySchema = z.object({
  plate: z.string().trim().min(1).max(PLATE_QUERY_MAX_LENGTH),
  at: timestampSchema,
});
export type FineLookupQuery = z.infer<typeof fineLookupQuerySchema>;

const vehicleRefSchema = z.object({ id: entityIdSchema, plate: z.string() });

export const fineLookupResponseSchema = z.object({
  /** Every bike that ever carried the plate, retired ones included. */
  vehicles: z.array(vehicleRefSchema.extend({ isActive: z.boolean() })),
  matches: z.array(z.object({ contract: contractSchema, vehicle: vehicleRefSchema })),
});
export type FineLookupResponse = z.infer<typeof fineLookupResponseSchema>;
