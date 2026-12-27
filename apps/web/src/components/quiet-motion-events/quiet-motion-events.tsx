'use client';

import { useServerInsertedHTML } from 'next/navigation';
import { useRef } from 'react';
import { QUIET_MOTION_EVENTS_SCRIPT } from './quiet-motion-events-script';

/**
 * Puts the script that keeps animation and transition events from React into the server's <head>,
 * once: it has to run before the first animation starts. Without it the page only does more work.
 */
export function QuietMotionEvents(): null {
  const sent = useRef(false);
  useServerInsertedHTML(() => {
    if (sent.current) return null;
    sent.current = true;
    return <script dangerouslySetInnerHTML={{ __html: QUIET_MOTION_EVENTS_SCRIPT }} />;
  });
  return null;
}
