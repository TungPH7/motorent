// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { PUMP_ART_SVG } from '~/lib/prices/pump-art';
import { dynamic, GET } from './route';

describe('GET /price-pump.svg', () => {
  it('serves the drawing as image/svg+xml, immutable for a year', async () => {
    expect(dynamic).toBe('force-static');
    const response = GET();
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/svg+xml');
    expect(response.headers.get('cache-control')).toBe('public, max-age=31536000, immutable');
    expect(await response.text()).toBe(PUMP_ART_SVG);
  });
});
