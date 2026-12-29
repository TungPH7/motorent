import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type * as ReactDom from 'react-dom';
import { preload } from 'react-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { bikeModelFixture, siteFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { PricePage } from './price-page';

vi.mock('react-dom', async (importOriginal) => ({
  ...(await importOriginal<typeof ReactDom>()),
  preload: vi.fn(),
}));

const DIGITS_FILE = 'google-sans-flex-sign-digits.woff2';
const css = readFileSync(join(import.meta.dirname, 'price-tokens.module.css'), 'utf8');
const show = (models: Parameters<typeof PricePage>[0]['models']) =>
  renderWithIntl(
    <PricePage models={models} locale="en" site={siteFixture()} now={new Date('2026-12-13')} />,
  );

describe('the digits of the leaves', () => {
  beforeEach(() => {
    vi.mocked(preload).mockClear();
  });

  it('are asked for with the page: found by the stylesheet, they left the leaves blank meanwhile', () => {
    show([bikeModelFixture()]);
    expect(preload).toHaveBeenCalledExactlyOnceWith(
      expect.stringMatching(/google-sans-flex-sign-digits.*\.woff2$/),
      { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' },
    );
  });

  it('come from the file the stylesheet names, so they are downloaded once', () => {
    expect(css).toContain(`fonts/${DIGITS_FILE}`);
  });

  it('are left out without a bike: that page has no leaves', () => {
    const { container } = show([]);
    expect(container.querySelector('[data-leaf]')).toBeNull();
    expect(preload).not.toHaveBeenCalled();
  });
});
