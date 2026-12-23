import { describe, expect, it } from 'vitest';
import { metersPerPixel, projectToPixels, tileLayout, zoomForRadius } from './tile-layout';

const DA_NANG = { lat: 16.0544, lng: 108.2022 };

describe('projectToPixels', () => {
  it('puts the origin in the middle of the world and 180° at its edge', () => {
    expect(projectToPixels({ lat: 0, lng: 0 }, 0)).toEqual({ x: 128, y: 128 });
    expect(projectToPixels({ lat: 0, lng: 180 }, 1)).toEqual({ x: 512, y: 256 });
  });
});

describe('metersPerPixel', () => {
  it('is the equator circumference over the world width at zoom 0', () => {
    expect(metersPerPixel(0, 0)).toBeCloseTo(156543.03, 1);
  });
});

describe('zoomForRadius', () => {
  it('picks the deepest zoom whose circle still fits', () => {
    expect(zoomForRadius(16.0544, 2000)).toBe(13);
    expect(zoomForRadius(16.0544, 5000)).toBe(12);
  });

  it('falls back to the minimum zoom for a circle that never fits', () => {
    expect(zoomForRadius(16.0544, 5_000_000)).toBe(3);
  });
});

describe('tileLayout', () => {
  it('covers the view with the tiles around the centre, row by row', () => {
    const tiles = tileLayout(DA_NANG, 14);
    expect(tiles).toHaveLength(9);
    const [first] = tiles;
    expect(first).toMatchObject({ key: '14/13115/7450' });
    expect(first?.left).toBeCloseTo(-39, 0);
    expect(first?.top).toBeCloseTo(-207.9, 1);
    expect(tiles[4]?.key).toBe('14/13116/7451');
    expect(tiles[4]?.url).toBe('https://tile.openstreetmap.org/14/13116/7451.png');
  });

  const column = (tile: { key: string }) => Number(tile.key.split('/')[1]);
  const row = (tile: { key: string }) => Number(tile.key.split('/')[2]);
  const distinct = (values: number[]) => [...new Set(values)];

  it('wraps tiles across the 180th meridian', () => {
    const tiles = tileLayout({ lat: 0, lng: 179.99 }, 3);
    expect(distinct(tiles.map(column))).toEqual([6, 7, 0, 1]);
  });

  it('leaves out the rows beyond the north pole', () => {
    // The view reaches above the world: row -1 does not exist.
    expect(distinct(tileLayout({ lat: 85.05, lng: 0 }, 3).map(row))).toEqual([0]);
  });

  it('leaves out the rows beyond the south pole', () => {
    expect(distinct(tileLayout({ lat: -85.05, lng: 0 }, 3).map(row))).toEqual([7]);
  });

  it('keeps the poles finite', () => {
    const { x, y } = projectToPixels({ lat: 90, lng: 0 }, 3);
    expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
    const tiles = tileLayout({ lat: 90, lng: 0 }, 3);
    expect(tiles.length).toBeGreaterThan(0);
    expect(tiles.every((tile) => Number.isFinite(tile.left) && Number.isFinite(tile.top))).toBe(
      true,
    );
  });
});
