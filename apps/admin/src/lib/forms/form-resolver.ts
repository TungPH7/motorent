import { zodResolver } from '@hookform/resolvers/zod';
import type { FieldValues, Resolver } from 'react-hook-form';
import type { z } from 'zod';

/** Form values where a number field may still be empty (null) before the user fills it. */
export type WithEmptyNumbers<T> = {
  [K in keyof T]: T[K] extends number
    ? number | null
    : T[K] extends readonly unknown[]
      ? T[K]
      : T[K] extends object
        ? WithEmptyNumbers<T[K]>
        : T[K];
};

/**
 * zodResolver for a form whose values are wider than the schema's input — an empty number field is
 * null until it is filled. The schema still checks every value, and null fails as "required".
 * This is the one place that widens the resolver's type.
 */
export function formResolver<FormValues extends FieldValues, Output extends FieldValues>(
  schema: z.ZodType<Output, FieldValues>,
): Resolver<FormValues, unknown, Output> {
  return zodResolver(schema) as unknown as Resolver<FormValues, unknown, Output>;
}
