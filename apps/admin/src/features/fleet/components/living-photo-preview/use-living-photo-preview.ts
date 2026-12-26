import type { Photo } from '@motorent/contracts/photos';
import type { MountedLivingPhoto } from '@motorent/living-photo/mount';
import type { Halo } from '@motorent/living-photo/renderer';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useTranslations } from 'use-intl';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { ApiError } from '~/lib/http/api-error';
import { codeMessage } from '~/lib/http/error-message';
import { photosApi } from '~/lib/photos/photos-api';
import { useColorMode } from '~/lib/theme/use-color-mode';

/** What the preview shows: the still photo while loading or where WebGL is missing, else the canvas. */
type PreviewState =
  { kind: 'loading' } | { kind: 'living' } | { kind: 'still' } | { kind: 'error'; code: string };

interface Files {
  photo: string;
  depth: string;
}

/**
 * The living photo of a model photo, drawn as the site draws it (packages/living-photo): the photo
 * and its depth map are read through the api as blobs (same origin, so WebGL may read them), shown
 * through object URLs that are revoked on close. The still photo holds the frame until the first
 * frame is drawn, and stays where the living photo cannot run, or comes back for good once the
 * canvas loses its WebGL context (the canvas is then empty). Dark mode cuts out the background
 * and draws the red halo, as A1 does.
 */
export function useLivingPhotoPreview(photo: Photo) {
  const t = useTranslations('fleet.livingPhoto');
  const tc = useTranslations('common');
  const translate = useDynamicTranslations();
  const { mode } = useColorMode();
  const halo: Halo = mode === 'dark' ? 'red' : 'shadow';
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [files, setFiles] = useState<Files | null>(null);
  const [state, setState] = useState<PreviewState>({ kind: 'loading' });

  useEffect(() => {
    let closed = false;
    /** The canvas lost its WebGL context: it is empty, so the still photo shows from now on. */
    let lost = false;
    let living: MountedLivingPhoto | null = null;
    const urls: string[] = [];
    const canvasAtOpen = canvasRef.current;
    const onContextLost = () => {
      if (closed || lost) return;
      lost = true;
      living?.destroy();
      living = null;
      setState({ kind: 'still' });
    };
    canvasAtOpen?.addEventListener('webglcontextlost', onContextLost);
    const open = async () => {
      const [photoBlob, depthBlob] = await Promise.all([
        photosApi.readFile(photo.id, 'photo'),
        photosApi.readFile(photo.id, 'depth'),
      ]);
      if (closed) return;
      const photoUrl = URL.createObjectURL(photoBlob);
      const depthUrl = URL.createObjectURL(depthBlob);
      urls.push(photoUrl, depthUrl);
      setFiles({ photo: photoUrl, depth: depthUrl });
      const { mountLivingPhoto } = await import('@motorent/living-photo/mount');
      const frame = frameRef.current;
      const canvas = canvasRef.current;
      if (closed || lost || frame === null || canvas === null) return;
      const mounted = await mountLivingPhoto({
        frame,
        canvas,
        photoUrl,
        depthUrl,
        halo,
        win: window,
      });
      // Closed, or its context lost, while it mounted: it still has to let go of its context and
      // listeners.
      if (closed || lost) {
        mounted?.destroy();
        return;
      }
      living = mounted;
      setState(mounted === null ? { kind: 'still' } : { kind: 'living' });
    };
    open().catch((error: unknown) => {
      if (!closed)
        setState({ kind: 'error', code: error instanceof ApiError ? error.code : 'UNKNOWN' });
    });
    return () => {
      closed = true;
      canvasAtOpen?.removeEventListener('webglcontextlost', onContextLost);
      living?.destroy();
      for (const url of urls) URL.revokeObjectURL(url);
    };
  }, [photo.id, halo]);

  const ratio =
    photo.width !== null && photo.height !== null ? `${photo.width} / ${photo.height}` : undefined;
  let note: string;
  if (state.kind === 'living') note = t('previewHint');
  else if (state.kind === 'still') note = t('stillOnly');
  else note = tc('loading');

  return {
    frameRef,
    canvasRef,
    living: state.kind === 'living',
    photoUrl: files?.photo ?? null,
    /** The frame keeps the photo's shape before it loads. */
    frameStyle: { aspectRatio: ratio } satisfies CSSProperties,
    /** In dark mode the still photo is cut out by the map's bike mask (its alpha), as on the site. */
    stillStyle: (halo === 'red' && files !== null
      ? { maskImage: `url("${files.depth}")` }
      : {}) satisfies CSSProperties,
    note,
    error: state.kind === 'error' ? codeMessage(translate, state.code) : null,
  };
}
