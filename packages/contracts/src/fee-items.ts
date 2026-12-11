import { z } from 'zod';
import { timestampSchema } from './dates.js';
import { entityIdSchema } from './ids.js';
import { vndSchema } from './money.js';

/** One line of the owner's fee table (a lost helmet, a lost key…); amounts are the owner's own. */
const feeItemShape = {
  name: z.string().trim().min(1).max(80),
  amountVnd: vndSchema,
};

export const feeItemInputSchema = z.strictObject(feeItemShape);
export const createFeeItemRequestSchema = feeItemInputSchema;
export type CreateFeeItemRequest = z.infer<typeof createFeeItemRequestSchema>;

export const updateFeeItemRequestSchema = z.strictObject({
  ...feeItemShape,
  isActive: z.boolean(),
});
export type UpdateFeeItemRequest = z.infer<typeof updateFeeItemRequestSchema>;

export const feeItemSchema = z.object({
  ...feeItemShape,
  id: entityIdSchema,
  isActive: z.boolean(),
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
});
export type FeeItem = z.infer<typeof feeItemSchema>;

export const feeItemListResponseSchema = z.object({ data: z.array(feeItemSchema) });
export type FeeItemListResponse = z.infer<typeof feeItemListResponseSchema>;
