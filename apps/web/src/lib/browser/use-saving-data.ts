'use client';

import { readEnvironment } from '@motorent/living-photo/capability';
import { useSyncExternalStore } from 'react';

/** The connection asks to save data (Save-Data; Chromium only): no depth map, no canvas. */
export const isSavingData = (): boolean => readEnvironment(window).saveData;

/** The server, and a photo that wants nothing extra, do not ask about the connection. */
const isNotSavingData = (): boolean => false;

/** It holds for the whole page view: nothing to watch. */
const subscribeToNothing = (): (() => void) => () => undefined;

/**
 * Whether the guest's connection saves data, once the page has hydrated; `wanted` false does not
 * ask. The first effects of a page run before the answer: they ask `isSavingData` themselves.
 */
export function useSavingData(wanted: boolean): boolean {
  return useSyncExternalStore(
    subscribeToNothing,
    wanted ? isSavingData : isNotSavingData,
    isNotSavingData,
  );
}
