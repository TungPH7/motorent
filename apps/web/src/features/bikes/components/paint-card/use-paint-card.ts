import { useEffect, useId, useState } from 'react';
import { useEarlyChoice } from '../paint-chips/use-early-choice';
import { FULL_ROWS } from './full-rows';

/**
 * The card's radios, and the rows a phone keeps folded. They start open when the bike in the poster
 * would be hidden, and stay open once they are: the button goes, so the keyboard moves on to the
 * first bike it brought.
 */
export function usePaintCard(
  current: number,
  chosen: string | null,
  onChoose: (key: string) => void,
) {
  const groupRef = useEarlyChoice(chosen, onChoose);
  const name = useId();
  const titleId = useId();
  const isHidden = current >= FULL_ROWS;
  const [open, setOpen] = useState(isHidden);
  const [toFocus, setToFocus] = useState(false);
  if (isHidden && !open) setOpen(true);

  useEffect(() => {
    if (!toFocus) return;
    groupRef.current?.querySelector<HTMLInputElement>('[data-rest] input')?.focus();
  }, [toFocus, groupRef]);

  return {
    groupRef,
    name,
    titleId,
    open,
    unfold: () => {
      setOpen(true);
      setToFocus(true);
    },
  };
}
