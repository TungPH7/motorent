import { z } from 'zod';
import type { DeliveryRule } from './delivery-fee.js';
import { vndSchema } from './money.js';

export const WEEKDAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] as const;
export type Weekday = (typeof WEEKDAYS)[number];

/** Local shop time `HH:mm`, 00:00–23:59. */
const TIME_OF_DAY_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
export const timeOfDaySchema = z
  .string()
  .refine((value) => TIME_OF_DAY_PATTERN.test(value), { params: { key: 'timeOfDay' } });

const dayHoursSchema = z.strictObject({
  day: z.enum(WEEKDAYS),
  closed: z.boolean(),
  opensAt: timeOfDaySchema,
  closesAt: timeOfDaySchema,
});

/** One entry per weekday, Monday first; the times of a closed day are kept but not checked. */
export const openingHoursSchema = z
  .array(dayHoursSchema)
  .length(WEEKDAYS.length)
  .superRefine((days, ctx) => {
    days.forEach((day, index) => {
      if (day.day !== WEEKDAYS[index]) {
        ctx.addIssue({
          code: 'custom',
          path: [index, 'day'],
          params: { key: 'weekdayOrder' },
          message: 'weekdayOrder',
        });
      }
      if (!day.closed && day.closesAt <= day.opensAt) {
        ctx.addIssue({
          code: 'custom',
          path: [index, 'closesAt'],
          params: { key: 'closesBeforeOpens' },
          message: 'closesBeforeOpens',
        });
      }
    });
  });
export type OpeningHours = z.infer<typeof openingHoursSchema>;

/** At most 50 km free: a larger number is a typo. */
export const MAX_FREE_DELIVERY_METERS = 50_000;

export const deliveryRuleSchema = z.strictObject({
  freeDistanceMeters: z.int().min(0).max(MAX_FREE_DELIVERY_METERS),
  feePerKmVnd: vndSchema,
}) satisfies z.ZodType<DeliveryRule>;

/** Everything the owner can rename or change about the shop (spec §6.9); no shop name is hard-coded. */
const shopSettingsShape = {
  shopName: z.string().trim().max(80),
  shortName: z.string().trim().max(30),
  phone: z.string().trim().max(30),
  address: z.string().trim().max(200),
  email: z.union([z.literal(''), z.email().max(254)]),
  /** null until the owner sets them. */
  openingHours: openingHoursSchema.nullable(),
  delivery: deliveryRuleSchema,
};

export const shopSettingsSchema = z.object(shopSettingsShape);
export type ShopSettings = z.infer<typeof shopSettingsSchema>;

/** The settings form always sends everything. */
export const updateShopSettingsRequestSchema = z.strictObject(shopSettingsShape);
export type UpdateShopSettingsRequest = z.infer<typeof updateShopSettingsRequestSchema>;
