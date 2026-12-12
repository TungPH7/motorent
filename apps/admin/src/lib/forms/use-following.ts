import { useCallback, useRef } from 'react';
import type { FieldValues, Path, PathValue, UseFormReturn } from 'react-hook-form';

/**
 * Fills a number field with what the shop works out, as long as staff have not typed their own:
 * a field still holding what was filled last (or empty) keeps following. react-hook-form's dirty
 * state cannot tell, as it compares with the (empty) start values.
 */
export function useFollowing<T extends FieldValues, R>(form: UseFormReturn<T, unknown, R>) {
  const filled = useRef<Partial<Record<string, number>>>({});
  return useCallback(
    (name: Path<T>, next: number | null | undefined) => {
      if (next === null || next === undefined) return;
      const current: unknown = form.getValues(name);
      const typedByStaff = current !== null && current !== filled.current[name];
      if (typedByStaff) return;
      filled.current[name] = next;
      if (current !== next) {
        form.setValue(name, next as PathValue<T, Path<T>>, {
          shouldValidate: form.formState.isSubmitted,
        });
      }
    },
    [form],
  );
}
