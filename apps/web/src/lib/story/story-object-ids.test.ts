import { describe, expect, it } from 'vitest';
import { STORY_OBJECT_IDS, storyObjectHref } from './story-object-ids';

describe('storyObjectHref', () => {
  it("points <use href> at the object's symbol in the sprite", () => {
    expect(STORY_OBJECT_IDS).toContain('scooter');
    expect(storyObjectHref('/story-objects.svg?v=0123abcd', 'scooter')).toBe(
      '/story-objects.svg?v=0123abcd#scooter',
    );
  });

  it("holds frame 4's objects: the km post, the key, the read ticks, the box ticked", () => {
    expect(STORY_OBJECT_IDS).toEqual(
      expect.arrayContaining(['km-post', 'key', 'tick', 'check', 'signature', 'tag-string']),
    );
  });

  it("holds frame 5's objects: the postage stamp, the postmark, the links' arrow", () => {
    expect(STORY_OBJECT_IDS).toEqual(
      expect.arrayContaining(['postage-stamp', 'postmark', 'arrow']),
    );
  });

  it("holds frame 6's objects: the receipt's barcode, the arrow drawn with the map's marker", () => {
    expect(STORY_OBJECT_IDS).toEqual(expect.arrayContaining(['barcode', 'marker-arrow']));
  });

  it("holds frame 7's objects: the permits' emblem, the licence's bike, the marker's loop", () => {
    expect(STORY_OBJECT_IDS).toEqual(
      expect.arrayContaining(['idp-emblem', 'licence-bike', 'marker-loop']),
    );
  });

  it("holds frame 8's objects: the rating's star, the sign's cord, the door's handle", () => {
    expect(STORY_OBJECT_IDS).toEqual(expect.arrayContaining(['star', 'sign-cord', 'door-handle']));
  });
});
