import type * as SiteData from '~/lib/api/site-data';
import { getSite } from '~/lib/api/site-data';
import { siteFixture } from '~/testing/msw/public-api';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactElement } from 'react';
import LocaleLayout from './layout';

vi.mock('next/font/local', () => ({ default: () => ({ variable: 'font-local' }) }));
vi.mock('next-intl/server', async () => ({
  ...(await import('~/testing/intl-server-mock')).intlServerMock(),
  getMessages: () => Promise.resolve({}),
}));
vi.mock('~/lib/api/articles-data', () => ({ getArticleEntries: () => Promise.resolve([]) }));
vi.mock('~/lib/api/site-data', async (importOriginal) => ({
  ...(await importOriginal<typeof SiteData>()),
  getSite: vi.fn(),
}));

/** The <html> element the layout renders, without rendering what is inside it. */
async function htmlElement(): Promise<ReactElement<Record<string, unknown>>> {
  const element = (await LocaleLayout({
    children: null,
    params: Promise.resolve({ locale: 'en' }),
  })) as ReactElement<Record<string, unknown>>;
  return element;
}

describe('LocaleLayout', () => {
  beforeEach(() => {
    vi.mocked(getSite).mockReset();
  });

  it('marks <html> with the running holiday theme', async () => {
    vi.mocked(getSite).mockResolvedValue(siteFixture({ activeTheme: 'MID_AUTUMN' }));
    const html = await htmlElement();
    expect(html.type).toBe('html');
    expect(html.props['data-theme']).toBe('mid-autumn');
  });

  it('leaves the attribute off when no theme runs', async () => {
    vi.mocked(getSite).mockResolvedValue(siteFixture({ activeTheme: null }));
    const html = await htmlElement();
    expect(html.props).not.toHaveProperty('data-theme');
  });
});
