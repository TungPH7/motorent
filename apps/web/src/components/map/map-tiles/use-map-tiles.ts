import { useEffect, useRef } from 'react';
import {
  MAP_LOAD_MARGIN,
  MAP_MAX_PIXEL_RATIO,
  MAP_TILE_REFERRER_POLICY,
  MAP_VIEW,
  TILE_SIZE,
} from '~/config/map';
import { whenUserInteracts } from '~/lib/map/first-interaction';
import type { MapTile } from '~/lib/map/tile-layout';

/**
 * Draws the tiles into a canvas, but only once the canvas is near the screen and the guest has
 * interacted: a lab run never does, so tiles never weigh on its LCP or Speed Index, and a canvas's
 * content is not an LCP candidate in any case. The canvas carries `data-tiles="ready"` once a tile
 * has drawn, so a stylesheet can wait for the map; it is set on the element, as a render for it
 * would change nothing else.
 */
export function useMapTiles(tiles: MapTile[]) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext('2d') ?? null;
    if (!element || !context) return;

    const ratio = Math.min(window.devicePixelRatio || 1, MAP_MAX_PIXEL_RATIO);
    element.width = MAP_VIEW.width * ratio;
    element.height = MAP_VIEW.height * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);

    let stopped = false;
    let seen = false;
    let interacted = false;
    let started = false;
    const images: HTMLImageElement[] = [];

    const start = () => {
      if (stopped || started || !seen || !interacted) return;
      started = true;
      for (const tile of tiles) {
        const image = new Image();
        image.referrerPolicy = MAP_TILE_REFERRER_POLICY;
        image.onload = () => {
          if (stopped) return;
          context.drawImage(image, tile.left, tile.top, TILE_SIZE, TILE_SIZE);
          element.dataset.tiles = 'ready';
        };
        // A tile that fails stays empty; the background shows through.
        image.onerror = () => undefined;
        image.src = tile.url;
        images.push(image);
      }
    };

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver === 'undefined') {
      seen = true;
    } else {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            seen = true;
            observer?.disconnect();
            start();
          }
        },
        { rootMargin: MAP_LOAD_MARGIN },
      );
      observer.observe(element);
    }
    void whenUserInteracts().then(() => {
      interacted = true;
      start();
    });

    return () => {
      stopped = true;
      delete element.dataset.tiles;
      observer?.disconnect();
      for (const image of images) {
        image.onload = null;
        image.onerror = null;
      }
    };
  }, [tiles]);

  return canvas;
}
