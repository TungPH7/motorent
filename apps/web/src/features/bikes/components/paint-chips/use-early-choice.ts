import { useEffect, useRef, type RefObject } from 'react';

/**
 * A guest may choose a radio before the page's script comes, and a browser may bring an earlier
 * choice back with the page: React hears of neither, so once it has taken over it asks the radios
 * which one is chosen.
 */
export function useEarlyChoice(
  chosen: string | null,
  onChoose: (key: string) => void,
): RefObject<HTMLFieldSetElement | null> {
  const groupRef = useRef<HTMLFieldSetElement>(null);
  useEffect(() => {
    const checked = groupRef.current?.querySelector<HTMLInputElement>('input:checked')?.value;
    if (checked !== undefined && checked !== chosen) onChoose(checked);
  }, [chosen, onChoose]);
  return groupRef;
}
