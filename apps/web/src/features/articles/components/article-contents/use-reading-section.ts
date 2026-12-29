'use client';

import { useEffect, useState } from 'react';

/** A section of the page, in its contents list. */
export interface ContentsItem {
  /** The id of the section's heading. */
  id: string;
  text: string;
}

/**
 * The part of the screen above the reading line, a fifth of the way down, and everything over it: a
 * heading is inside as long as the reader has come to it, also after a leap over several sections.
 * The line is near the top, or a short section would hand the mark on as soon as its link is used.
 */
const READ_SO_FAR = '1000000px 0px -80% 0px';

/**
 * The id of the section being read: the last whose heading has passed the reading line, the first
 * before that. Null on the server, while the page hydrates, and in a browser without an observer.
 */
export function useReadingSection(items: readonly ContentsItem[]): string | null {
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const passed = new Map<string, boolean>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) passed.set(target.id, isIntersecting);
        const reading = items.findLast(({ id }) => passed.get(id)) ?? items[0];
        setCurrent(reading?.id ?? null);
      },
      { rootMargin: READ_SO_FAR },
    );
    for (const { id } of items) {
      const heading = document.getElementById(id);
      if (heading) observer.observe(heading);
    }
    return () => observer.disconnect();
  }, [items]);

  return current;
}
