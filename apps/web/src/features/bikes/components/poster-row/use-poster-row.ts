import { useEffect, useRef, useState, type RefObject } from 'react';

export interface PosterRowState {
  /** The open poster's place in the row: the first until the guest opens another. */
  open: number;
  /** True once the guest has opened a poster: only then does anything move. */
  moved: boolean;
  openPoster: (index: number) => void;
  rowRef: RefObject<HTMLDivElement | null>;
}

/**
 * Which poster of a row stands open (on a wide screen; the cards below it are all alike). The
 * button that opens a poster goes away with it, so the focus moves on to the link it uncovers.
 */
export function usePosterRow(): PosterRowState {
  const rowRef = useRef<HTMLDivElement>(null);
  const [{ open, moved }, setState] = useState({ open: 0, moved: false });

  useEffect(() => {
    if (!moved) return;
    rowRef.current
      ?.querySelector<HTMLAnchorElement>('[data-open] a[data-see]')
      ?.focus({ preventScroll: true });
  }, [open, moved]);

  return { open, moved, openPoster: (index) => setState({ open: index, moved: true }), rowRef };
}
