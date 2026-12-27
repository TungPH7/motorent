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
});
