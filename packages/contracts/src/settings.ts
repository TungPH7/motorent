import { z } from 'zod';
import { chatAppSchema, chatChannelsSchema, secondAppsSchema } from './chat.js';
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
        });
      }
      if (!day.closed && day.closesAt <= day.opensAt) {
        ctx.addIssue({
          code: 'custom',
          path: [index, 'closesAt'],
          params: { key: 'closesBeforeOpens' },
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

/** The shop's Google review page, asked of guests when they return the bike; https only. */
export const googleReviewUrlSchema = z.union([
  z.literal(''),
  z.url({ protocol: /^https$/ }).max(500),
]);

/** A chat app as stored: switched off ones keep whatever handle was typed. */
const storedChatChannelSchema = z.object({
  app: chatAppSchema,
  handle: z.string(),
  enabled: z.boolean(),
});

export const shopSettingsSchema = z.object({
  ...shopSettingsShape,
  /** Every app, in CHAT_APPS order. */
  chatChannels: z.array(storedChatChannelSchema),
  /** The second chat app of every site language. */
  secondApps: secondAppsSchema,
  googleReviewUrl: z.string(),
});
export type ShopSettings = z.infer<typeof shopSettingsSchema>;

/** The settings form always sends everything but the chat settings, which have their own. */
export const updateShopSettingsRequestSchema = z.strictObject(shopSettingsShape);
export type UpdateShopSettingsRequest = z.infer<typeof updateShopSettingsRequestSchema>;

/** The chat section of the settings (ADM-SET05): every app, and the review link. */
export const updateChatSettingsRequestSchema = z.strictObject({
  chatChannels: chatChannelsSchema,
  secondApps: secondAppsSchema,
  googleReviewUrl: googleReviewUrlSchema,
});
export type UpdateChatSettingsRequest = z.output<typeof updateChatSettingsRequestSchema>;
export type ChatSettingsInput = z.input<typeof updateChatSettingsRequestSchema>;
