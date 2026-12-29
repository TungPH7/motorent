import { z } from 'zod';

/** Phase 1 keeps books in whole Vietnamese đồng (spec §6.3.2). */
export const MAX_VND = 1_000_000_000;

export const vndSchema = z.int().min(0).max(MAX_VND);
