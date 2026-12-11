import { z } from 'zod';
import { timestampSchema } from './dates.js';
import { entityIdSchema } from './ids.js';

/** A shop location; in Phase 1 also the pick-up point deliveries are measured from. */
const locationShape = {
  name: z.string().trim().min(1).max(60),
  address: z.string().trim().min(1).max(200),
};

export const locationInputSchema = z.strictObject(locationShape);
export const createLocationRequestSchema = locationInputSchema;
export type CreateLocationRequest = z.infer<typeof createLocationRequestSchema>;

export const updateLocationRequestSchema = z.strictObject({
  ...locationShape,
  isActive: z.boolean(),
});
export type UpdateLocationRequest = z.infer<typeof updateLocationRequestSchema>;

export const locationSchema = z.object({
  ...locationShape,
  id: entityIdSchema,
  isActive: z.boolean(),
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
});
export type Location = z.infer<typeof locationSchema>;

export const locationListResponseSchema = z.object({ data: z.array(locationSchema) });
export type LocationListResponse = z.infer<typeof locationListResponseSchema>;
