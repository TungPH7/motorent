import { useState, type FormEvent } from 'react';
import type { LookupFilters } from '../contracts-page/use-contracts-page';

/**
 * The lookup form: edited freely, applied to the list (and the address bar) on "Tìm". The page keys
 * it on the address bar's filters, so "Bỏ lọc", a tab or Back start it afresh.
 */
export function useContractFilters(current: LookupFilters, onApply: (next: LookupFilters) => void) {
  const [values, setValues] = useState<LookupFilters>(current);
  return {
    values,
    /** How many filters the list is under now (the folded filters say so). */
    activeCount: Object.values(current).filter((value) => value !== '').length,
    set: (key: keyof LookupFilters, value: string) =>
      setValues((before) => ({ ...before, [key]: value })),
    onSubmit: (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      onApply({ ...values, q: values.q.trim() });
    },
  };
}
