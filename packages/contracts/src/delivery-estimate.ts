import { z } from 'zod';
import { timestampSchema } from './dates.js';
import { entityIdSchema } from './ids.js';

/** Ask for the road distance from a location to a delivery address (spec §6.3.2). */
export const deliveryEstimateRequestSchema = z.strictObject({
  locationId: entityIdSchema,
  address: z.string().trim().min(1).max(200),
});
export type DeliveryEstimateRequest = z.infer<typeof deliveryEstimateRequestSchema>;

/** The service's answer, kept so a hold can cite it instead of trusting a number from the client. */
export const deliveryEstimateSchema = z.object({
  id: entityIdSchema,
  locationId: entityIdSchema,
  address: z.string(),
  distanceMeters: z.int(),
  createdAt: timestampSchema,
});
export type DeliveryEstimate = z.infer<typeof deliveryEstimateSchema>;
