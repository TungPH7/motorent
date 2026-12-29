// @vitest-environment node
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { blockAt, blocks, readCss, without } from '~/testing/css-blocks';
import { coverSizes, STAMP } from './cover-sizes';

const css = readCss(join(import.meta.dirname, 'faq-tokens.module.css'));
const WIDE = '@media (min-width: 64rem)';
const token = (text: string, name: string) => new RegExp(`--faq-${name}: ([^;]+);`).exec(text)?.[1];

describe('coverSizes', () => {
  it('knows the stamp as the tokens draw it', () => {
    const phone = without(css, WIDE);
    const [wide = ''] = blocks(css, WIDE);
    expect(token(phone, 'stamp')).toBe(String(STAMP.phone));
    expect(token(blockAt(wide, 0), 'stamp')).toBe(String(STAMP.wide));
    expect(token(phone, 'stamp-ratio')).toBe(`1 / ${STAMP.height}`);
    expect(token(phone, 'stamp-rim')).toBe(String(STAMP.rim));
  });

  it('asks for a wide cover as wide as the stamp’s height lays it out, not as its window', () => {
    // 113 px high at 1440 and 77 on a phone: a 16:9 photo is 201 and 137 px wide there.
    expect(coverSizes({ width: 1600, height: 900 })).toBe('(min-width: 64rem) 12.6rem, 8.6rem');
  });

  it('takes a cover of unknown size for a landscape one', () => {
    expect(coverSizes({ width: null, height: null })).toBe('(min-width: 64rem) 12.6rem, 8.6rem');
  });

  it('asks for a cover narrower than the window as wide as the window', () => {
    expect(coverSizes({ width: 900, height: 1600 })).toBe('(min-width: 64rem) 5.9rem, 4rem');
  });
});
