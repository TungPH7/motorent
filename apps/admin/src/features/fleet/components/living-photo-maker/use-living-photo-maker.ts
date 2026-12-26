import type { Photo, PhotoListResponse } from '@motorent/contracts/photos';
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
import { FIRST_DOWNLOAD_MB } from '~/lib/living-photo/model-files';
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

/** The list with the saved photo in place (its new depth map), as the api will answer next. */
function withSaved(
  list: PhotoListResponse | undefined,
  saved: Photo,
): PhotoListResponse | undefined {
  if (list === undefined) return undefined;
  return { ...list, data: list.data.map((each) => (each.id === saved.id ? saved : each)) };
}

/** The stable code the screen translates: the maker's own, the api's, or UNKNOWN. */
function failureCode(error: unknown): string {
  return error instanceof LivingPhotoError || error instanceof ApiError ? error.code : 'UNKNOWN';
}

/**
 * Makes the living photo (depth map) of a model photo in this browser: picks WebGPU or
 * WebAssembly, downloads the two models (or reads them from the browser cache) with a percent,
 * runs them step by step and saves the map. A model file fetched during a step (WebGPU failed it,
 * so it runs on WebAssembly) shows its percent, then the step again. "Hủy" or leaving the page
 * stops the run; one run at a time (a start while another holds the maker does nothing). The
 * downloaded models are dropped after each run. A run that saved its map (even when cancelled
 * during the upload, which takes no signal) puts the saved photo in the list at once, then
 * reloads it, so the card shows the map before the maker is free again.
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
    let step: MakeStep | null = null;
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
            // A file fetched during a step is in: the step goes on.
            if (step !== null && percent === PERCENT) {
              setState({ kind: 'working', step });
              return;
            }
            setState((previous) =>
              previous.kind === 'downloading' && previous.percent === percent
                ? previous
                : { kind: 'downloading', percent },
            );
          },
          signal,
        );
        const saved = await makeDepthMap(
          photo.id,
          deps,
          (next) => {
            step = next;
            show({ kind: 'working', step: next });
          },
          signal,
        );
        const listKey = photoListKey(photo.ownerType, photo.ownerId);
        queryClient.setQueryData<PhotoListResponse>(listKey, (list) => withSaved(list, saved));
        show(IDLE);
        toast.show(t('saved'), 'info');
        void queryClient.invalidateQueries({ queryKey: listKey });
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
    /** How much the first run downloads, while it downloads: from the model files' sizes. */
    downloadHint:
      state.kind === 'downloading'
        ? t('downloadHint', { min: FIRST_DOWNLOAD_MB.min, max: FIRST_DOWNLOAD_MB.max })
        : null,
    error: state.kind === 'error' ? codeMessage(translate, state.code) : null,
    previewing,
    openPreview: () => setPreviewing(true),
    closePreview: () => setPreviewing(false),
  };
}
