import type { Photo } from '@motorent/contracts/photos';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'use-intl';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { ApiError } from '~/lib/http/api-error';
import { codeMessage } from '~/lib/http/error-message';
import { useMediaQuery } from '~/lib/layout/use-media-query';
import { pickBackend } from '~/lib/living-photo/backend';
import { LivingPhotoError } from '~/lib/living-photo/living-photo-error';
import { claimMaker, releaseMaker, useMakingPhotoId } from '~/lib/living-photo/maker-lock';
import { makeDepthMap, type MakeStep } from '~/lib/living-photo/make-depth-map';
import { photoListKey } from '~/lib/photos/photos-query';

/** Where the maker stands: what the card shows under the photo. */
export type MakerState =
  | { kind: 'idle' }
  | { kind: 'downloading'; percent: number | null }
  | { kind: 'working'; step: MakeStep }
  | { kind: 'error'; code: string };

export interface LivingPhotoMaker {
  state: MakerState;
  start: () => void;
  cancel: () => void;
}

/** The models need a laptop or desktop (spec §5.7.2): on a narrower screen the card says so. */
const MAKER_SCREEN_QUERY = '(min-width: 64rem)';

const IDLE: MakerState = { kind: 'idle' };
const PERCENT = 100;

/** How much of both model files is in, once their size is known. */
function percentOf(loaded: number, total: number | null): number | null {
  if (total === null || total <= 0) return null;
  return Math.min(PERCENT, Math.floor((loaded / total) * PERCENT));
}

/** A cancel (the signal's AbortError, a DOMException that is not an Error in every realm). */
function isAbort(error: unknown): boolean {
  return (
    typeof error === 'object' && error !== null && 'name' in error && error.name === 'AbortError'
  );
}

/** The stable code the screen translates: the maker's own, the api's, or UNKNOWN. */
function failureCode(error: unknown): string {
  return error instanceof LivingPhotoError || error instanceof ApiError ? error.code : 'UNKNOWN';
}

/**
 * Makes the living photo (depth map) of a model photo in this browser: picks WebGPU or
 * WebAssembly, downloads the two models (or reads them from the browser cache) with a percent,
 * runs them step by step and saves the map. "Hủy", leaving the page or a new start stops the run;
 * the downloaded models are dropped after each run. A run that saved its map (even when cancelled
 * during the upload, which takes no signal) reloads the photo list, so the card shows it.
 */
export function useLivingPhotoMaker(photo: Photo): LivingPhotoMaker {
  const t = useTranslations('fleet.livingPhoto');
  const toast = useToast();
  const queryClient = useQueryClient();
  const [state, setState] = useState<MakerState>(IDLE);
  const runRef = useRef<AbortController | null>(null);

  const stop = useCallback(() => {
    const run = runRef.current;
    runRef.current = null;
    if (run === null) return;
    run.abort();
    releaseMaker(run);
  }, []);

  useEffect(() => stop, [stop]);

  const start = useCallback(() => {
    const run = new AbortController();
    if (!claimMaker(photo.id, run)) return;
    runRef.current = run;
    const { signal } = run;
    const current = () => runRef.current === run && !signal.aborted;
    const show = (next: MakerState) => {
      if (current()) setState(next);
    };
    show({ kind: 'downloading', percent: null });
    void (async () => {
      try {
        const backend = await pickBackend(navigator);
        // Loaded on the first run: the model download and its workers stay out of the main bundle.
        const { createBrowserDeps } = await import('~/lib/living-photo/browser-deps');
        const deps = await createBrowserDeps(
          backend,
          (loaded, total) => {
            const percent = percentOf(loaded, total);
            if (!current()) return;
            setState((previous) =>
              previous.kind === 'downloading' && previous.percent === percent
                ? previous
                : { kind: 'downloading', percent },
            );
          },
          signal,
        );
        await makeDepthMap(photo.id, deps, (step) => show({ kind: 'working', step }), signal);
        show(IDLE);
        toast.show(t('saved'), 'info');
        await queryClient.invalidateQueries({
          queryKey: photoListKey(photo.ownerType, photo.ownerId),
        });
      } catch (error) {
        // A cancelled run is already idle; a cancel is never an error to show.
        show(isAbort(error) ? IDLE : { kind: 'error', code: failureCode(error) });
      } finally {
        if (runRef.current === run) runRef.current = null;
        releaseMaker(run);
      }
    })();
  }, [photo.id, photo.ownerType, photo.ownerId, queryClient, toast, t]);

  const cancel = useCallback(() => {
    stop();
    setState(IDLE);
  }, [stop]);

  return { state, start, cancel };
}

/** The maker as its card shows it: texts, the screen check, the one-at-a-time rule, the preview. */
export function useLivingPhotoMakerView(photo: Photo) {
  const t = useTranslations('fleet.livingPhoto');
  const translate = useDynamicTranslations();
  const maker = useLivingPhotoMaker(photo);
  const onComputer = useMediaQuery(MAKER_SCREEN_QUERY);
  const making = useMakingPhotoId();
  const [previewing, setPreviewing] = useState(false);
  const { state } = maker;

  let progress: string | null = null;
  if (state.kind === 'downloading') {
    progress =
      state.percent === null
        ? t('downloadingUnknown')
        : t('downloading', { percent: state.percent });
  } else if (state.kind === 'working') {
    progress = t(`steps.${state.step}`);
  }

  return {
    ...maker,
    ready: photo.depthUrl !== null,
    onComputer,
    /** Another photo's living photo is being made: this one waits. */
    waiting: making !== null && making !== photo.id,
    progress,
    error: state.kind === 'error' ? codeMessage(translate, state.code) : null,
    previewing,
    openPreview: () => setPreviewing(true),
    closePreview: () => setPreviewing(false),
  };
}
