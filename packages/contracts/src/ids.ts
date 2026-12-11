import { z } from 'zod';

/** A record id as the api issues it (cuid); requests only check it is a sane string. */
export const entityIdSchema = z.string().min(1).max(64);
