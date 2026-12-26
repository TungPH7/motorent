'use client';

import { canAnimate, readEnvironment } from '@motorent/living-photo/capability';
import type { MountedLivingPhoto } from '@motorent/living-photo/mount';
import type { Halo } from '@motorent/living-photo/renderer';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { THEME_ATTRIBUTE } from '~/config/theme';
import { runWhenIdle } from '~/lib/browser/run-when-idle';
import { readMode } from '~/lib/theme/theme-store';

/** How long after the page loaded the living photo waits before loading at an idle moment. */
export const LIVING_PHOTO_IDLE_MS = 3000;

/** The custom property that hands the depth map to the dark-mode mask (living-photo.module.css). */
const DEPTH_PROPERTY = '--living-photo-depth';

/** A red halo on a dark page, a grey shadow on a light one. */
const pageHalo = (): Halo => (readMode() === 'dark' ? 'red' : 'shadow');

/**
 * A model photo that may come alive. With a depth map, it waits for the first interaction or an
 * idle moment after load (runWhenIdle), checks the device (canAnimate), puts a canvas over the
 * still image and loads the renderer (its own chunk); once the first frame is drawn, the frame is
 * marked living and the still image hides. The halo follows the page's mode. Leaving the page
 * cancels the wait and ends the living photo, also one that finishes mounting afterwards.
 */
export function useLivingPhoto(src: string, depthSrc: string | null) {
  const frameRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  /** The photo (and map) a living photo is for: state set for another pair does not apply. */
  const photoKey = depthSrc === null ? null : `${src} ${depthSrc}`;
  /** The pair whose canvas is up: the device may animate it. */
  const [started, setStarted] = useState<string | null>(null);
  /** The pair whose first frame is drawn: the still image may hide. */
  const [drawn, setDrawn] = useState<string | null>(null);
  const hasCanvas = photoKey !== null && started === photoKey;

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
    let living: MountedLivingPhoto | null = null;
    let modeObserver: MutationObserver | null = null;

    const mount = async () => {
      const { mountLivingPhoto } = await import('@motorent/living-photo/mount');
      const frame = frameRef.current;
      const canvas = canvasRef.current;
      if (ended || frame === null || canvas === null) return;
      // The size next/image chose for this screen: the pixels the guest already sees, so the
      // first frame matches the still image.
      const shown = imageRef.current?.currentSrc ?? '';
      let halo = pageHalo();
      const result = await mountLivingPhoto({
        frame,
        canvas,
        photoUrl: shown === '' ? src : shown,
        depthUrl: depthSrc,
        halo,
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
      living = result;
      const followMode = () => {
        const next = pageHalo();
        if (next === halo) return;
        halo = next;
        result.setHalo(next);
      };
      // The mode may have changed while it mounted.
      followMode();
      modeObserver = new MutationObserver(followMode);
      modeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: [THEME_ATTRIBUTE],
      });
      setDrawn(photoKey);
    };

    mount().catch(() => {
      // The chunk did not load: the still image stays.
      if (!ended) setStarted(null);
    });
    return () => {
      ended = true;
      modeObserver?.disconnect();
      living?.destroy();
    };
  }, [hasCanvas, photoKey, src, depthSrc]);

  return {
    frameRef,
    imageRef,
    canvasRef,
    hasDepth: depthSrc !== null,
    hasCanvas,
    living: hasCanvas && drawn === photoKey,
    /** The depth map for the dark-mode mask; the CSS applies it in dark mode only. */
    frameStyle:
      depthSrc === null ? undefined : ({ [DEPTH_PROPERTY]: `url("${depthSrc}")` } as CSSProperties),
  };
}
