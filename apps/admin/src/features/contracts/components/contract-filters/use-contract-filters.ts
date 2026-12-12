import { useState, type FormEvent } from 'react';
import type { LookupFilters } from '../contracts-page/use-contracts-page';

/** The lookup form: edited freely, applied to the list (and the address bar) on "Tìm". */
export function useContractFilters(current: LookupFilters, onApply: (next: LookupFilters) => void) {
  const [values, setValues] = useState<LookupFilters>(current);
  return {
    values,
    set: (key: keyof LookupFilters, value: string) =>
      setValues((before) => ({ ...before, [key]: value })),
    onSubmit: (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      onApply({ ...values, q: values.q.trim() });
    },
  };
}
