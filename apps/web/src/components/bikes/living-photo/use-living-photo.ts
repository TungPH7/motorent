'use client';

import { canAnimate, readEnvironment } from '@motorent/living-photo/capability';
import type { MountedLivingPhoto } from '@motorent/living-photo/mount';
import type { Halo } from '@motorent/living-photo/renderer';
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { THEME_ATTRIBUTE } from '~/config/theme';
import { preloadImage } from '~/lib/browser/preload-image';
import { runWhenIdle } from '~/lib/browser/run-when-idle';
import { isSavingData, useSavingData } from '~/lib/browser/use-saving-data';
import { readMode } from '~/lib/theme/theme-store';

/** How long after the page loaded the living photo waits before loading at an idle moment. */
export const LIVING_PHOTO_IDLE_MS = 3000;

/** The custom property that hands the depth map to the dark-mode mask (living-photo.module.css). */
const DEPTH_PROPERTY = '--living-photo-depth';

/** A red halo on a dark page; a grey shadow on a light one, and always on a scenery of its own. */
const haloFor = (dark: boolean, ownGround: boolean): Halo =>
  dark && !ownGround ? 'red' : 'shadow';

export interface LivingPhotoOptions {
  /** Cut out here, with this frame's mask or as a card (an island). */
  cutout: boolean;
  /** Cut out by the page, with a mask of its own: the map laid twice (a poster). */
  cutByPage?: boolean;
  /** Never a canvas. */
  still?: boolean;
  onLivingChange?: ((living: boolean) => void) | undefined;
}

/** Calls back when the page's mode changes (the theme script and the toggle set it on <html>). */
function subscribeToMode(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: [THEME_ATTRIBUTE],
  });
  return () => observer.disconnect();
}

/** A photo without a depth map does not watch the mode. */
const subscribeToNothing = (): (() => void) => () => undefined;
const isDarkPage = (): boolean => readMode() === 'dark';
/** The server does not know the mode: light, so its HTML and the first render agree. */
const isDarkOnServer = (): boolean => false;

/**
 * A model photo that may come alive. With a depth map:
 * - on the first interaction or an idle moment after load (runWhenIdle), it checks the device
 *   (canAnimate);
 * - the map loads (low priority, after the still image, once) only when something uses it: dark
 *   mode's mask (not on a data-saving connection), or the canvas of a device that may animate. Once
 *   it is decoded, the frame is marked `data-mask="ready"`, which lets dark mode cut the bike out and
 *   draw the CSS halo. Until then, or for good if the map cannot load, the whole photo shows, and it
 *   never comes alive;
 * - with the map in and the device able, it puts a canvas over the still image and loads the
 *   renderer (its own chunk); once the first frame is drawn, the frame is marked living and the
 *   still image hides. A canvas that loses its WebGL context goes, and the still image stays.
 * A cut-out photo (on an island) wants its map in both modes, to stand there without its
 * background. Without a map, on a data-saving connection, or when the map cannot load, it is a card
 * instead. A photo the page cuts out itself (on a poster) wants its map for the canvas only.
 * A still photo (`still`) never has a canvas, and lets go of the one it had; its mask or card stays.
 * The halo follows the page's mode, except on an island or a poster. Leaving the page cancels the
 * waits and the map's download, and ends the living photo, also one that finishes mounting
 * afterwards.
 */
export function useLivingPhoto(
  src: string,
  depthSrc: string | null,
  { cutout, cutByPage = false, still = false, onLivingChange }: LivingPhotoOptions,
) {
  /** The canvas draws the bike without its background. */
  const ownGround = cutout || cutByPage;
  const frameRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  /** The living photo on the canvas, and the halo it draws now. */
  const mountedRef = useRef<{ photo: MountedLivingPhoto; halo: Halo } | null>(null);
  /** The photo (and map) a living photo is for: state set for another pair does not apply. */
  const photoKey = depthSrc === null ? null : `${src} ${depthSrc}`;
  /** The pair whose depth map is loaded and decoded: the mask and the renderer may use it. */
  const [mapReady, setMapReady] = useState<string | null>(null);
  /** The pair the device may animate (checked at the first interaction or idle moment). */
  const [started, setStarted] = useState<string | null>(null);
  /** The pair whose first frame is drawn: the still image may hide. */
  const [drawn, setDrawn] = useState<string | null>(null);
  /** The pair whose depth map could not be loaded. */
  const [mapFailed, setMapFailed] = useState<string | null>(null);
  const savingData = useSavingData(cutout && depthSrc !== null);
  const darkPage = useSyncExternalStore(
    depthSrc === null ? subscribeToNothing : subscribeToMode,
    isDarkPage,
    isDarkOnServer,
  );
  const hasMap = photoKey !== null && mapReady === photoKey;
  const hasCanvas = hasMap && started === photoKey && !still;
  const living = hasCanvas && drawn === photoKey;
  /** Something wants the map (the canvas, or a mask) and it is not in yet. */
  const loadMap =
    photoKey !== null &&
    !hasMap &&
    (cutout || (started === photoKey && !still) || (darkPage && !cutByPage));
  const isCard = photoKey === null || savingData || mapFailed === photoKey;

  useEffect(() => {
    const image = imageRef.current;
    if (!loadMap || photoKey === null || depthSrc === null || image === null) return;
    // A data-saving connection never uses it: no mask, and canAnimate keeps the still image.
    if (isSavingData()) return;
    const controller = new AbortController();
    const preload = () => {
      preloadImage(window, depthSrc, controller.signal).then(
        () => {
          if (!controller.signal.aborted) setMapReady(photoKey);
        },
        // Missing, unreadable or cancelled: the photo stays whole and still.
        () => {
          if (!controller.signal.aborted) setMapFailed(photoKey);
        },
      );
    };
    // The photo first: the map must not take its bandwidth (it is the page's LCP).
    if (image.complete) preload();
    else image.addEventListener('load', preload, { once: true });
    return () => {
      image.removeEventListener('load', preload);
      controller.abort();
    };
  }, [loadMap, photoKey, depthSrc]);

  useEffect(() => {
    if (photoKey === null) return;
    return runWhenIdle(
      window,
      () => {
        if (canAnimate(readEnvironment(window))) setStarted(photoKey);
      },
      { idleTimeoutMs: LIVING_PHOTO_IDLE_MS },
    );
  }, [photoKey]);

  useEffect(() => {
    if (!hasCanvas || depthSrc === null) return;
    let ended = false;
    let mounted: MountedLivingPhoto | null = null;
    // A lost WebGL context (a phone drops it when the page goes to the background) leaves the
    // canvas empty: the canvas goes and the still image shows again at once, for good (it is the
    // still image the guest saw first, and a restored context would need a second swap).
    const canvasAtMount = canvasRef.current;
    const onContextLost = () => setStarted(null);
    canvasAtMount?.addEventListener('webglcontextlost', onContextLost);

    const mount = async () => {
      const { mountLivingPhoto } = await import('@motorent/living-photo/mount');
      const frame = frameRef.current;
      const canvas = canvasRef.current;
      if (ended || frame === null || canvas === null) return;
      // The size next/image chose for this screen: the pixels the guest already sees, so the
      // first frame matches the still image.
      const shown = imageRef.current?.currentSrc ?? '';
      const halo = haloFor(isDarkPage(), ownGround);
      const result = await mountLivingPhoto({
        frame,
        canvas,
        photoUrl: shown === '' ? src : shown,
        depthUrl: depthSrc,
        halo,
        cutout: ownGround,
        thinEdge: cutByPage,
        win: window,
      });
      // Gone while it mounted: it still has to let go of its context and listeners.
      if (ended) {
        result?.destroy();
        return;
      }
      if (result === null) {
        setStarted(null);
        return;
      }
      mounted = result;
      mountedRef.current = { photo: result, halo };
      setDrawn(photoKey);
    };

    mount().catch(() => {
      // The chunk did not load: the still image stays.
      if (!ended) setStarted(null);
    });
    return () => {
      ended = true;
      canvasAtMount?.removeEventListener('webglcontextlost', onContextLost);
      mountedRef.current = null;
      mounted?.destroy();
      // A canvas that comes back (a still photo chosen again) is blank until its own first frame:
      // the still image shows until then.
      setDrawn(null);
    };
  }, [hasCanvas, photoKey, src, depthSrc, ownGround, cutByPage]);

  // The halo follows the page's mode, also a change made while it mounted.
  useEffect(() => {
    const current = mountedRef.current;
    if (!living || current === null) return;
    const halo = haloFor(darkPage, ownGround);
    if (halo === current.halo) return;
    current.halo = halo;
    current.photo.setHalo(halo);
  }, [living, darkPage, ownGround]);

  useEffect(() => {
    onLivingChange?.(living);
  }, [living, onLivingChange]);

  return {
    frameRef,
    imageRef,
    canvasRef,
    hasDepth: depthSrc !== null,
    hasMap,
    hasCanvas,
    living,
    /** How a cut-out photo stands: without its background, or as a card; else undefined. */
    cutoutState: cutout ? (isCard ? 'card' : 'on') : undefined,
    /** The depth map for the mask; the CSS applies it once the map is ready. */
    frameStyle:
      depthSrc === null ? undefined : ({ [DEPTH_PROPERTY]: `url("${depthSrc}")` } as CSSProperties),
  };
}
