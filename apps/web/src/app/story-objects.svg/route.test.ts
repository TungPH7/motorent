// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { STORY_OBJECTS_SVG } from '~/lib/story/story-objects';
import { dynamic, GET } from './route';

describe('GET /story-objects.svg', () => {
  it('serves the sprite as image/svg+xml, immutable for a year', async () => {
    expect(dynamic).toBe('force-static');
    const response = GET();
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/svg+xml');
    expect(response.headers.get('cache-control')).toBe('public, max-age=31536000, immutable');
    expect(await response.text()).toBe(STORY_OBJECTS_SVG);
  });
});
