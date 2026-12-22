import { z } from 'zod';
import { entityIdSchema } from './ids.js';
import { openingHoursSchema } from './settings.js';
import { vndSchema } from './money.js';

/** The numbers an article takes from A2 instead of typing them (spec §6.5). */
export const SHOP_VALUE_KEYS = [
  'MODEL_DAY',
  'MODEL_WEEK',
  'MODEL_MONTH',
  'MODEL_HOUR',
  'MODEL_DEPOSIT',
  'DELIVERY_FREE_DISTANCE',
  'DELIVERY_FEE_PER_KM',
  'OPENING_HOURS',
] as const;
export type ShopValueKey = (typeof SHOP_VALUE_KEYS)[number];
export const shopValueKeySchema = z.enum(SHOP_VALUE_KEYS);

const MODEL_KEYS: readonly ShopValueKey[] = [
  'MODEL_DAY',
  'MODEL_WEEK',
  'MODEL_MONTH',
  'MODEL_HOUR',
  'MODEL_DEPOSIT',
];

/** A reference to one number: the five model prices need a model, the other three do not. */
export const shopValueRefSchema = z
  .object({ key: shopValueKeySchema, modelId: entityIdSchema.nullable() })
  .superRefine((ref, ctx) => {
    const needsModel = MODEL_KEYS.includes(ref.key);
    if (needsModel !== (ref.modelId !== null)) {
      ctx.addIssue({ code: 'custom', path: ['modelId'], params: { key: 'shopValueModel' } });
    }
  });
export type ShopValueRef = z.infer<typeof shopValueRefSchema>;

/** The key a value is filed under in a public article: `MODEL_DAY:<modelId>` or `OPENING_HOURS`. */
export function shopValueId(ref: ShopValueRef): string {
  return ref.modelId === null ? ref.key : `${ref.key}:${ref.modelId}`;
}

/** A number as A3 resolves it; A1 formats it in the reader's language (VND only, no conversion). */
export const shopValueSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('VND'), amount: vndSchema }),
  z.object({ type: z.literal('DISTANCE'), meters: z.number().min(0) }),
  z.object({ type: z.literal('OPENING_HOURS'), hours: openingHoursSchema }),
]);
export type ShopValue = z.infer<typeof shopValueSchema>;

/** What A2's picker lists: a number with its current value and the model it belongs to. */
export const shopValueChoiceSchema = z.object({
  ref: shopValueRefSchema,
  value: shopValueSchema,
  modelName: z.string().nullable(),
});
export type ShopValueChoice = z.infer<typeof shopValueChoiceSchema>;
