// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { OG_COLORS } from './og-style';

const css = readFileSync(join(import.meta.dirname, '../../styles/tokens.css'), 'utf8');
const light = /:root\s*\{([\s\S]*?)\n\s*\}/.exec(css)?.[1] ?? '';
const token = (name: string) =>
  new RegExp(`--${name}:\\s*(#[0-9a-f]{6})\\b`, 'i').exec(light)?.[1]?.toLowerCase();

describe('Open Graph colours', () => {
  it("are the site's light colours (next/og cannot read CSS variables)", () => {
    expect(OG_COLORS).toEqual({
      brand: token('color-brand'),
      bg: token('color-bg'),
      ink: token('color-ink'),
      muted: token('color-muted'),
    });
  });
});
