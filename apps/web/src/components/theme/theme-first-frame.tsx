'use client';

import { useServerInsertedHTML } from 'next/navigation';
import { useLayoutEffect, useRef } from 'react';
import { THEME_ATTRIBUTE } from '~/config/theme';
import { applyStoredTheme, THEME_SCRIPT, THEME_SCRIPT_ARGUMENTS } from './theme-script';

/**
 * Puts the theme script into the server's <head>, once, so the first frame has the right colours
 * (§6.6.5) — on 404 pages too, which Next sends as an error document whose <body> is empty. If
 * the script did not run, the mode is set before the browser paints the hydrated page.
 */
export function ThemeFirstFrame(): null {
  const sent = useRef(false);
  useServerInsertedHTML(() => {
    if (sent.current) return null;
    sent.current = true;
    return <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />;
  });
  useLayoutEffect(() => {
    if (document.documentElement.hasAttribute(THEME_ATTRIBUTE)) return;
    applyStoredTheme(...THEME_SCRIPT_ARGUMENTS);
  }, []);
  return null;
}
