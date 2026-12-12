/** A shallow copy of `value` without `keys`, e.g. the ids and dates a form does not edit. */
export function withoutKeys<T extends object, K extends keyof T>(
  value: T,
  ...keys: K[]
): Omit<T, K> {
  const copy = { ...value };
  for (const key of keys) Reflect.deleteProperty(copy, key);
  return copy;
}
