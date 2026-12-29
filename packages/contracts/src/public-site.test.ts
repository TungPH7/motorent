import { describe, expect, it } from 'vitest';
import { publicBikeModelSchema, publicSiteSchema } from './public-site.js';

describe('public site', () => {
  it('parses homeHero with wide and tall null', () => {
    const { homeHero } = publicSiteSchema.shape;
    expect(homeHero.parse({ wide: null, tall: null })).toEqual({ wide: null, tall: null });
    const image = { url: 'http://s3.test/hero.jpg', width: 1600, height: null };
    expect(homeHero.parse({ wide: image, tall: null }).wide).toEqual(image);
    expect(homeHero.safeParse({ wide: null }).success).toBe(false);
  });

  it('public model parses island null and islandLandmark null', () => {
    const shape = publicBikeModelSchema.pick({ island: true, islandLandmark: true });
    const none = { island: null, islandLandmark: null };
    expect(shape.parse(none)).toEqual(none);
    expect(shape.safeParse({}).success).toBe(false);
  });

  it('a model from an older api parses with no units and photos of no colour', () => {
    const shape = publicBikeModelSchema.pick({ units: true, photos: true });
    const photo = { url: 'http://s3.test/lead.jpg', depthUrl: null, width: 1600, height: 1200 };
    expect(shape.parse({ photos: [photo] })).toEqual({
      units: [],
      photos: [{ ...photo, color: null }],
    });
    expect(shape.parse({ photos: [{ ...photo, color: 'RED' }] }).photos[0]?.color).toBe('RED');
  });

  it('a unit gives its plate, colour, model year and status', () => {
    const unit = {
      plate: '43T1-000.01',
      color: 'BLUE',
      modelYear: null,
      availability: { status: 'BACK_ON', availableFrom: '2027-01-02' },
    };
    const { units } = publicBikeModelSchema.shape;
    expect(units.parse([{ ...unit, odometerKm: 10, id: 'v1' }])).toEqual([unit]);
    expect(units.safeParse([{ ...unit, color: 'PURPLE' }]).success).toBe(false);
  });
});
