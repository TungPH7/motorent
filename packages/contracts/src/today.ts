import { z } from 'zod';
import { contractSchema } from './contracts.js';
import { calendarDateSchema } from './dates.js';
import { holdSchema } from './holds.js';

/** "Hôm nay": what goes out and comes back until the end of tomorrow, late ones included. */
export const todayResponseSchema = z.object({
  /** The shop date the lists were cut from. */
  date: calendarDateSchema,
  pickups: z.array(holdSchema),
  returns: z.array(contractSchema),
  /** The owner's view of the risk (§6.3.4); null for staff. */
  rentals: z.object({ active: z.int(), unlicensed: z.int() }).nullable(),
});
export type TodayResponse = z.infer<typeof todayResponseSchema>;
