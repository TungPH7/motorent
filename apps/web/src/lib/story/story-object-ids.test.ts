import { describe, expect, it } from 'vitest';
import { STORY_OBJECT_IDS, storyObjectHref } from './story-object-ids';

describe('storyObjectHref', () => {
  it("points <use href> at the object's symbol in the sprite", () => {
    expect(STORY_OBJECT_IDS).toContain('scooter');
    expect(storyObjectHref('/story-objects.svg?v=0123abcd', 'scooter')).toBe(
      '/story-objects.svg?v=0123abcd#scooter',
    );
  });
});
