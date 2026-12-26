import { useSyncExternalStore } from 'react';

/** The run that holds the maker, and the photo it makes. */
interface Claim {
  photoId: string;
  run: AbortController;
}

let claim: Claim | null = null;
const listeners = new Set<() => void>();

function changed(): void {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Takes the maker for one run. One living photo is made at a time in a tab: each run holds two
 * models (FIRST_DOWNLOAD_MB in model-files.ts) and downloads them the first time, so a second run
 * would double both.
 * False when another run holds it.
 */
export function claimMaker(photoId: string, run: AbortController): boolean {
  if (claim !== null) return false;
  claim = { photoId, run };
  changed();
  return true;
}

/** Gives the maker back; a run that no longer holds it (cancelled, then restarted) changes nothing. */
export function releaseMaker(run: AbortController): void {
  if (claim?.run !== run) return;
  claim = null;
  changed();
}

/** The photo whose living photo is being made in this tab, or null. */
export function useMakingPhotoId(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => claim?.photoId ?? null,
    () => null,
  );
}
