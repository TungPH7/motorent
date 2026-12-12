import { z } from 'zod';
import { timestampSchema } from './dates.js';
import { technicalStatusSchema } from './fleet.js';
import { entityIdSchema } from './ids.js';

/** Longest window the calendar loads at once (two months). */
export const CALENDAR_MAX_DAYS = 62;
const MS_PER_DAY = 86_400_000;

export const calendarQuerySchema = z
  .object({ from: timestampSchema, to: timestampSchema })
  .superRefine((range, ctx) => {
    const span = Date.parse(range.to) - Date.parse(range.from);
    const issue = (key: string) => ctx.addIssue({ code: 'custom', path: ['to'], params: { key } });
    if (span <= 0) issue('calendarRangeEmpty');
    else if (span > CALENDAR_MAX_DAYS * MS_PER_DAY) issue('calendarRangeTooLong');
  });
export type CalendarQuery = z.infer<typeof calendarQuerySchema>;

export const calendarVehicleSchema = z.object({
  id: entityIdSchema,
  plate: z.string(),
  bikeModelName: z.string(),
  technicalStatus: technicalStatusSchema,
});
export type CalendarVehicle = z.infer<typeof calendarVehicleSchema>;

/** What occupies a bike for a while: a hold, or a rental under way. */
export const calendarEntrySchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('HOLD'),
    holdId: entityIdSchema,
    vehicleId: entityIdSchema,
    customerName: z.string(),
    pickupAt: timestampSchema,
    returnAt: timestampSchema,
    overdue: z.boolean(),
  }),
  z.object({
    kind: z.literal('CONTRACT'),
    contractId: entityIdSchema,
    vehicleId: entityIdSchema,
    customerName: z.string(),
    pickupAt: timestampSchema,
    returnAt: timestampSchema,
    /** Past its return time and not returned yet. */
    overdue: z.boolean(),
    /** Some required photos are not on the server yet. */
    missingPhotos: z.boolean(),
  }),
]);
export type CalendarEntry = z.infer<typeof calendarEntrySchema>;

export const calendarResponseSchema = z.object({
  vehicles: z.array(calendarVehicleSchema),
  entries: z.array(calendarEntrySchema),
});
export type CalendarResponse = z.infer<typeof calendarResponseSchema>;
