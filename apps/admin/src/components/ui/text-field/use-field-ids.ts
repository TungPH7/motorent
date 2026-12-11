import { useId } from 'react';

/** Ids that tie a label, its control and the hint or error below it together. */
export function useFieldIds(id: string | undefined, hasDescription: boolean) {
  const generated = useId();
  const inputId = id ?? generated;
  const descriptionId = hasDescription ? `${inputId}-description` : undefined;
  return { inputId, descriptionId };
}
