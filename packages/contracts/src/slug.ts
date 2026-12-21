import { z } from 'zod';

/** A model's slug is part of its page address on the public site. */
export const SLUG_MAX = 60;

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const slugSchema = z
  .string()
  .max(SLUG_MAX)
  .refine((value) => SLUG_PATTERN.test(value), { params: { key: 'slug' } });

/** A slug from a name: no marks (đ is a letter of its own, not a mark), lower case, dashes, cut at `max`. */
export function slugify(text: string, max: number = SLUG_MAX): string {
  return text
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, max)
    .replace(/^-+|-+$/g, '');
}
