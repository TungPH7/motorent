// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LOGO_SIZE_PX } from './brand-assets';

const css = readFileSync(join(import.meta.dirname, '../../styles/tokens.css'), 'utf8');
/** The browser's default 1rem. */
const ROOT_FONT_PX = 16;

describe('the header logo', () => {
  it('is drawn at the size the header gives it (--size-logo)', () => {
    const rem = Number(/--size-logo:\s*([\d.]+)rem/.exec(css)?.[1]);
    expect(LOGO_SIZE_PX).toBe(rem * ROOT_FONT_PX);
  });
});
