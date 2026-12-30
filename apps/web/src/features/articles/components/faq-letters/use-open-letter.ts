'use client';

import { useEffect } from 'react';

/** The folded letter an address names (`#question-…`), in any language; null for anything else. */
function foldedLetter(hash: string): HTMLDetailsElement | null {
  let id: string;
  try {
    id = decodeURIComponent(hash.slice(1));
  } catch {
    return null;
  }
  const target = document.getElementById(id);
  return target instanceof HTMLDetailsElement && !target.open ? target : null;
}

/**
 * The browser jumps to a <details> by its id but leaves it closed: this opens it, when the page
 * loads, when the address changes, and from a link the guest clicks once more.
 */
export function useOpenLetter() {
  useEffect(() => {
    const openNamed = () => {
      const letter = foldedLetter(window.location.hash);
      if (letter === null) return;
      letter.open = true;
      // Open it is larger, and may have moved to a row of its own.
      letter.scrollIntoView();
    };
    // Before the browser follows the link: it then jumps to the letter where it stands open.
    const openLinked = ({ target }: MouseEvent) => {
      const link = target instanceof Element ? target.closest('a') : null;
      const { origin, pathname } = window.location;
      if (!link || link.origin !== origin || link.pathname !== pathname) return;
      const letter = foldedLetter(link.hash);
      if (letter) letter.open = true;
    };
    openNamed();
    window.addEventListener('hashchange', openNamed);
    document.addEventListener('click', openLinked);
    return () => {
      window.removeEventListener('hashchange', openNamed);
      document.removeEventListener('click', openLinked);
    };
  }, []);
}
