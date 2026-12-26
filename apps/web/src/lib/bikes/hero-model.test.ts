import { describe, expect, it } from 'vitest';
import { bikeModelFixture, modelPhotoFixture } from '~/testing/msw/public-api';
import { heroModel } from './hero-model';

const PHOTO = [modelPhotoFixture('https://photos.test/public/bike-models/m/p.jpg')];

describe('heroModel', () => {
  it('prefers the first electric model with a photo, then any model with a photo, else none', () => {
    const lead = bikeModelFixture({ slug: 'lead', photos: PHOTO });
    const bareEvo = bikeModelFixture({ slug: 'evo-bare', type: 'ELECTRIC', photos: [] });
    const evo = bikeModelFixture({ slug: 'evo', type: 'ELECTRIC', photos: PHOTO });
    expect(heroModel([lead, bareEvo, evo])?.slug).toBe('evo');
    expect(heroModel([bareEvo, lead])?.slug).toBe('lead');
    expect(heroModel([bareEvo])).toBeNull();
  });
});
