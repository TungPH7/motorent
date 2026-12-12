import { z } from 'zod';

/** A record id as the api issues it (cuid); requests only check it is a sane string. */
export const entityIdSchema = z.string().min(1).max(64);

/** Who did something, as the api names them: their id and display name. */
export const personRefSchema = z.object({ id: entityIdSchema, displayName: z.string() });
export type PersonRef = z.infer<typeof personRefSchema>;
