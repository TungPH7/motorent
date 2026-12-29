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

/** Browsers stop a fraction of a pixel short of the end. */
const END_ROOM_PX = 2;

/** The page is scrolled to its end: a last section too short to reach the line is the one in view. */
const isAtEnd = () =>
  window.scrollY > 0 &&
  window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - END_ROOM_PX;

/**
 * The id of the section being read: the last whose heading has passed the reading line, the first
 * before that, the last of all at the end of the page. Null on the server, while the page hydrates, and in a browser without an observer.
 */
export function useReadingSection(items: readonly ContentsItem[]): string | null {
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const passed = new Map<string, boolean>();
    const mark = () => {
      const reading = isAtEnd()
        ? items.at(-1)
        : (items.findLast(({ id }) => passed.get(id)) ?? items[0]);
      setCurrent(reading?.id ?? null);
    };
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) passed.set(target.id, isIntersecting);
        mark();
      },
      { rootMargin: READ_SO_FAR },
    );
    for (const { id } of items) {
      const heading = document.getElementById(id);
      if (heading) observer.observe(heading);
    }
    window.addEventListener('scroll', mark, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', mark);
    };
  }, [items]);

  return current;
}
