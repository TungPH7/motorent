import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { STORY_OBJECT_IDS } from './story-object-ids';
import { STORY_OBJECTS_PATH, STORY_OBJECTS_SVG, STORY_OBJECTS_URL } from './story-objects';

const sprite = () => new DOMParser().parseFromString(STORY_OBJECTS_SVG, 'image/svg+xml');

describe('STORY_OBJECTS_SVG', () => {
  it('every id has one symbol with that id', () => {
    const svg = sprite();
    expect(svg.querySelector('parsererror')).toBeNull();
    for (const id of STORY_OBJECT_IDS) {
      const found = svg.querySelectorAll(`[id="${id}"]`);
      expect(found, id).toHaveLength(1);
      expect(found[0]?.tagName).toBe('symbol');
      expect(found[0]?.getAttribute('viewBox')).toMatch(/^0 0 \d+ \d+$/);
    }
    expect(svg.querySelectorAll('symbol')).toHaveLength(STORY_OBJECT_IDS.length);
  });

  it('draws nothing by itself, and paints only with story tokens', () => {
    const root = sprite().documentElement;
    expect([...root.children].map((child) => child.tagName)).toEqual(['defs']);
    // Colours come from the page (custom properties inherit into <use>): no colour of its own, so
    // dark mode reaches the objects and a holiday theme does not.
    expect(STORY_OBJECTS_SVG).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|\bfill="|\bstroke="/i);
    for (const [, value] of STORY_OBJECTS_SVG.matchAll(/(?:fill|stroke):([^;"]+)/g)) {
      expect(value).toMatch(/^(none|var\(--story-[\w-]+\))$/);
    }
  });
});

describe('the key', () => {
  it("has a red tag with four round corners and a hole in the page's colour", () => {
    const tag = sprite().querySelector('[id="key"] g');
    expect(tag?.querySelector('rect')?.getAttribute('rx')).toBe('12');
    // Turned on its ring, it reaches past the drawing's box: a symbol would cut that corner off.
    expect(tag?.closest('symbol')?.getAttribute('style')).toBe('overflow:visible');
    expect(tag?.querySelector('rect')?.getAttribute('style')).toContain('--story-color-red');
    expect(tag?.querySelector('circle')?.getAttribute('style')).toContain('--story-color-key-hole');
  });
});

describe('STORY_OBJECTS_URL', () => {
  it("the URL carries the sprite's hash", () => {
    expect(STORY_OBJECTS_PATH).toBe('/story-objects.svg');
    const hash = createHash('sha256').update(STORY_OBJECTS_SVG).digest('hex').slice(0, 8);
    expect(STORY_OBJECTS_URL).toBe(`/story-objects.svg?v=${hash}`);
  });
});
