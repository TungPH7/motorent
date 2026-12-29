import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';
import { bikeModelFixture, bikeUnitFixture, modelPhotoFixture } from '~/testing/msw/public-api';
import { MESSAGES } from '~/testing/render';
import { bikeOutlines } from './bike-outlines';
import { unitViews } from './unit-view';

const BASE = 'https://photos.test/public/bike-models/evo';
const BOX = { width: 40, height: 30, left: 8, top: 15, boxWidth: 20, boxHeight: 10 };
const RED = {
  ...modelPhotoFixture(`${BASE}/red.jpg`),
  depthUrl: `${BASE}/red.depth.png`,
  color: 'RED' as const,
};

const evo = bikeModelFixture({
  slug: 'vinfast-evo',
  name: 'VinFast Evo',
  photos: [RED],
  units: [
    bikeUnitFixture({ plate: '43T1-000.01', color: 'RED' }),
    bikeUnitFixture({ plate: '43T1-000.02', color: 'BLUE' }),
  ],
});

function outlinesOf(model: typeof evo, box: typeof BOX | null = BOX) {
  const context = {
    locale: 'en' as const,
    rates: null,
    now: new Date('2026-12-29T03:00:00Z'),
    boxes: { '/photos/bike-models/evo/red.jpg': box },
    t: createTranslator({ locale: 'en', messages: MESSAGES.en, namespace: 'bikes' }),
  };
  const views = unitViews(model, context);
  // A bike whose colour nobody has set, as the site had them for a while.
  const unpainted = { key: '43T1-000.03', color: null, photo: null };
  return bikeOutlines(model, [...views, unpainted], context);
}

describe('the outlines of a model’s bikes', () => {
  it('name each bike that has a paint and no photo, and no other, with one shape and one tag for all', () => {
    const outlines = outlinesOf(evo);
    expect(outlines).toMatchObject({ box: BOX, photo: { color: 'RED' }, tag: 'No photo yet' });
    expect(outlines?.labels).toEqual({
      '43T1-000.02': 'The shape of a VinFast Evo in blue paint',
    });
  });

  it('are null, with nothing to send to the browser, when every colour has a photo', () => {
    expect(outlinesOf({ ...evo, units: evo.units.slice(0, 1) })).toBeNull();
  });

  it('are null without a photo whose depth map has been read', () => {
    expect(outlinesOf(evo, null)).toBeNull();
    expect(outlinesOf({ ...evo, photos: [{ ...RED, depthUrl: null }] })).toBeNull();
    expect(outlinesOf({ ...evo, photos: [] })).toBeNull();
  });
});
