import { zodResolver } from '@hookform/resolvers/zod';
import {
  set,
  type FieldError,
  type FieldErrors,
  type FieldValues,
  type Resolver,
} from 'react-hook-form';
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

const isFieldError = (node: unknown): node is FieldError =>
  typeof node === 'object' &&
  node !== null &&
  typeof (node as { type?: unknown }).type === 'string';

/** Each error of the tree with its dotted path ("payment.foreignCash.amount"). */
function leaves(node: unknown, path: string): [string, FieldError][] {
  if (isFieldError(node)) return [[path, node]];
  if (typeof node !== 'object' || node === null) return [];
  return Object.entries(node).flatMap(([key, child]) =>
    leaves(child, path === '' ? key : `${path}.${key}`),
  );
}

/**
 * zodResolver for a form whose values are wider than the schema's input — an empty number field is
 * null until it is filled. The schema still checks every value, and null fails as "required".
 * A form that hands its values to the request schema through `.pipe` gets that schema's errors
 * under the request's names; `formFieldOf` puts them back under the form's own fields
 * (`{ 'payment.foreignCash.amount': 'foreignAmount' }`), so each shows where staff typed it.
 * This is the one place that widens the resolver's type.
 */
export function formResolver<FormValues extends FieldValues, Output extends FieldValues>(
  schema: z.ZodType<Output, FieldValues>,
  formFieldOf: Readonly<Record<string, string>> = {},
): Resolver<FormValues, unknown, Output> {
  const resolve = zodResolver(schema) as unknown as Resolver<FormValues, unknown, Output>;
  return async (values, context, options) => {
    const result = await resolve(values, context, options);
    if (Object.keys(result.errors).length === 0) return result;
    const errors: FieldErrors<FormValues> = {};
    for (const [path, error] of leaves(result.errors, '')) {
      set(errors, formFieldOf[path] ?? path, error);
    }
    return { values: {}, errors };
  };
}
