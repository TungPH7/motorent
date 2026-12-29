import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { PUMP_ART_SVG, PUMP_ART_URL } from './pump-art';
import { PUMP_PARTS } from './pump-parts';

const sprite = () => new DOMParser().parseFromString(PUMP_ART_SVG, 'image/svg+xml');

describe('PUMP_ART_SVG', () => {
  it('has each part once, in the box of the whole drawing, and draws nothing by itself', () => {
    const svg = sprite();
    expect(svg.querySelector('parsererror')).toBeNull();
    expect([...svg.documentElement.children].map(({ tagName }) => tagName)).toEqual(['defs']);
    const parts = [...svg.querySelectorAll('symbol')];
    expect(parts.map(({ id }) => id).sort()).toEqual([...PUMP_PARTS].sort());
    for (const part of parts) expect(part.getAttribute('viewBox')).toBe('0 0 560 900');
  });

  it('has no colour missing in either light', () => {
    expect(PUMP_ART_SVG).not.toContain('undefined');
    const colours = (id: string) =>
      [...(sprite().querySelector(`[id="${id}"]`)?.querySelectorAll('[fill],[stroke]') ?? [])]
        .length;
    expect(colours('pump-night')).toBe(colours('pump-day'));
  });

  it('has an address that changes with it', () => {
    const version = createHash('sha256').update(PUMP_ART_SVG).digest('hex').slice(0, 8);
    expect(PUMP_ART_URL).toBe(`/price-pump.svg?v=${version}`);
  });
});
