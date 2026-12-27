// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { CHAT_MARKS_SVG } from '~/lib/chat/chat-marks';
import { GET } from './route';

describe('GET /chat-marks.svg', () => {
  it('serves the marks as SVG, kept for a year (their address changes with them)', async () => {
    const response = GET();
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/svg+xml');
    expect(response.headers.get('cache-control')).toBe('public, max-age=31536000, immutable');
    expect(await response.text()).toBe(CHAT_MARKS_SVG);
  });
});
