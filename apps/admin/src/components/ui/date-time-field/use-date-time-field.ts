import type { ChangeEvent } from 'react';
import { fromShopInput, toShopInput } from '~/lib/time/shop-time';

/** The input's text on the shop's clock, and the moment it names when it changes. */
export function useDateTimeField(value: string | null, onChange: (value: string | null) => void) {
  return {
    text: value === null ? '' : toShopInput(value),
    handleChange: (event: ChangeEvent<HTMLInputElement>) =>
      onChange(fromShopInput(event.target.value)),
  };
}
