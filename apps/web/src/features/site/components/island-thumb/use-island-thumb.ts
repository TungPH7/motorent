'use client';

import { getImageProps } from 'next/image';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { preloadImage } from '~/lib/browser/preload-image';
import { isSavingData, useSavingData } from '~/lib/browser/use-saving-data';
import type { IslandBike } from '../island-section/use-island-section';

/** The custom property that hands the small depth map to the mask (island-thumb.module.css). */
const MASK_PROPERTY = '--island-thumb-mask';

/**
 * The mask's width in CSS pixels; next/image hands out its double, enough for a bike of 4rem on a
 * dense screen (some 8 KB). The full map is for the stage.
 */
const MASK_WIDTH = 128;

type MapState = 'waiting' | 'ready' | 'failed';

/** The site's own small copy of a depth map; its alpha is the bike. */
function smallMap(depthSrc: string): string {
  return getImageProps({ src: depthSrc, alt: '', width: MASK_WIDTH, height: MASK_WIDTH }).props.src;
}

/**
 * Whether a thumb can stand its bike on the island, and the mask that cuts the bike out. The map
 * loads after the photo, at low priority, and the mask applies once it is decoded: a mask that has
 * not loaded would hide the bike for good. A data-saving connection never loads it.
 */
export function useIslandThumb(photo: IslandBike['photo'], island: IslandBike['island']) {
  const photoRef = useRef<HTMLImageElement>(null);
  const [map, setMap] = useState<MapState>('waiting');
  const mask = island === null || photo.depthSrc === null ? null : smallMap(photo.depthSrc);

  const savingData = useSavingData(mask !== null);

  useEffect(() => {
    const image = photoRef.current;
    if (mask === null || image === null || isSavingData()) return;
    const controller = new AbortController();
    const settle = (state: MapState) => {
      if (!controller.signal.aborted) setMap(state);
    };
    const load = () => {
      preloadImage(window, mask, controller.signal).then(
        () => settle('ready'),
        () => settle('failed'),
      );
    };
    if (image.complete) load();
    else image.addEventListener('load', load, { once: true });
    return () => {
      image.removeEventListener('load', load);
      controller.abort();
    };
  }, [mask]);

  return {
    photoRef,
    onIsland: mask !== null && map !== 'failed' && !savingData,
    maskReady: map === 'ready',
    maskStyle: mask === null ? undefined : ({ [MASK_PROPERTY]: `url("${mask}")` } as CSSProperties),
  };
}
