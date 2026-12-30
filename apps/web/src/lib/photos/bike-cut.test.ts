import { describe, expect, it } from 'vitest';
import { bikeCut } from './bike-cut';
import type { ModelPhoto } from './model-photos';

const PHOTO: ModelPhoto = {
  src: '/photos/bike-models/evo/red.jpg',
  depthSrc: '/photos/bike-models/evo/red.depth-1.png',
  width: 1200,
  height: 1000,
  color: 'RED',
};
const BOX = { width: 600, height: 500, left: 60, top: 50, boxWidth: 480, boxHeight: 400 };

describe('bikeCut', () => {
  it('lays the photo so that the bike in it fills the frame, cut out by its depth map', () => {
    const cut = bikeCut(PHOTO, BOX);
    expect(cut).toMatchObject({
      ratio: 1.2,
      photoRatio: 1.2,
      photo: { width: '125.00%', left: '-12.50%', top: '-12.50%' },
    });
    expect(cut.mask).toContain(encodeURIComponent(PHOTO.depthSrc ?? ''));
  });

  it('shows the photo whole when no one knows where the bike is', () => {
    expect(bikeCut(PHOTO, null)).toEqual({ ratio: 1.2, photoRatio: 1.2, photo: null, mask: null });
    expect(bikeCut({ ...PHOTO, width: null }, null).ratio).toBeCloseTo(4 / 3);
  });
});
