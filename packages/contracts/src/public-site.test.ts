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
});
