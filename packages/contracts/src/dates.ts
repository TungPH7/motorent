import { z } from 'zod';

/** A calendar day without time or zone (`YYYY-MM-DD`), for dates like a purchase or a warranty end. */
export const calendarDateSchema = z.iso.date();
/** A calendar day as `YYYY-MM-DD`. */
export type IsoDate = z.infer<typeof calendarDateSchema>;

/** A moment in time as the api sends it (ISO 8601, UTC). */
export const timestampSchema = z.iso.datetime();
