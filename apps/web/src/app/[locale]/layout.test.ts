import type * as ServerEnv from '~/config/env/server-env';
import type * as SiteData from '~/lib/api/site-data';
import { getSite } from '~/lib/api/site-data';
import { SiteFooter } from '~/components/layout/site-footer/site-footer';
import { ContactTrackingProvider } from '~/lib/measurement/contact-tracking-provider';
import { Measurement } from '~/features/measurement/components/measurement';
import { siteFixture } from '~/testing/msw/public-api';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { draftMode } from 'next/headers';
import { isValidElement, type ReactElement, type ReactNode } from 'react';
import LocaleLayout, { generateMetadata } from './layout';

// serverEnv() reads the environment once, so each test sets the flag through this stand-in.
const env = vi.hoisted(() => ({ indexing: true }));
vi.mock('~/config/env/server-env', async (importOriginal) => {
  const original = await importOriginal<typeof ServerEnv>();
  return {
    ...original,
    serverEnv: () => ({ ...original.serverEnv(), SITE_INDEXING: env.indexing }),
  };
});
vi.mock('next/font/local', () => ({ default: () => ({ variable: 'font-local' }) }));
vi.mock('next/headers', () => ({ draftMode: vi.fn() }));
vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock(),
);
vi.mock('next-intl/server', async () => ({
  ...(await import('~/testing/intl-server-mock')).intlServerMock(),
  getMessages: () => Promise.resolve({}),
}));
vi.mock('~/lib/api/articles-data', () => ({ getArticleEntries: () => Promise.resolve([]) }));
vi.mock('~/lib/api/site-data', async (importOriginal) => ({
  ...(await importOriginal<typeof SiteData>()),
  getSite: vi.fn(),
}));

const MEASUREMENT = {
  ga4Id: 'G-TEST1234',
  adsId: null,
  adsChatLabel: null,
  adsCallLabel: null,
};

/** The <html> element the layout renders, without rendering what is inside it. */
async function htmlElement(locale = 'en'): Promise<ReactElement<Record<string, unknown>>> {
  const element = (await LocaleLayout({
    children: null,
    params: Promise.resolve({ locale }),
  })) as ReactElement<Record<string, unknown>>;
  return element;
}

/** The first element of `type` anywhere in the tree the layout returned. */
function findElement(node: ReactNode, type: unknown): ReactElement<Record<string, unknown>> | null {
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = findElement(child as ReactNode, type);
      if (found) return found;
    }
    return null;
  }
  if (!isValidElement<Record<string, unknown>>(node)) return null;
  if (node.type === type) return node;
  return findElement(node.props['children'] as ReactNode, type);
}

/** Nothing counts: no provider settings, and the footer offers no cookie settings. */
async function expectMeasurementOff() {
  const html = await htmlElement();
  expect(findElement(html, ContactTrackingProvider)?.props['config']).toBeNull();
  expect(findElement(html, SiteFooter)?.props['showCookieSettings']).toBe(false);
}

describe('LocaleLayout', () => {
  beforeEach(() => {
    vi.mocked(getSite).mockReset();
    vi.mocked(draftMode).mockResolvedValue({ isEnabled: false } as Awaited<
      ReturnType<typeof draftMode>
    >);
    env.indexing = true;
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

  it('preloads the Vietnamese face on a Vietnamese page, elsewhere only for the shown name', async () => {
    // The header shows the short name: the long one's letters are not on the first screen.
    vi.mocked(getSite).mockResolvedValue(
      siteFixture({ shortName: 'Motorent', shopName: 'Tiệm thử' }),
    );
    expect(findElement(await htmlElement('en'), 'link')).toBeNull();
    // A tag of the page, not React's preload(): the shop's name is known only once the site has
    // been read, and a preload() asked for after a wait can miss the page's head.
    expect(findElement(await htmlElement('vi'), 'link')?.props).toEqual({
      rel: 'preload',
      as: 'font',
      type: 'font/woff2',
      crossOrigin: 'anonymous',
      href: expect.stringMatching(/google-sans-flex-vietnamese.*\.woff2$/) as string,
    });
    vi.mocked(getSite).mockResolvedValue(siteFixture({ shortName: '', shopName: 'Tiệm thử' }));
    expect(findElement(await htmlElement('en'), 'link')).not.toBeNull();
  });

  describe('measurement', () => {
    it('renders <Measurement> with the ids and the privacy page when all three conditions hold', async () => {
      vi.mocked(getSite).mockResolvedValue(siteFixture({ measurement: MEASUREMENT }));
      const found = findElement(await htmlElement(), Measurement);
      expect(found?.props).toEqual({ ids: MEASUREMENT, privacyHref: '/en/privacy' });
      const html = await htmlElement();
      expect(findElement(html, ContactTrackingProvider)?.props['config']).toEqual(MEASUREMENT);
      expect(findElement(html, SiteFooter)?.props['showCookieSettings']).toBe(true);
    });

    it('renders nothing while the site is not indexed (a temporary address)', async () => {
      env.indexing = false;
      vi.mocked(getSite).mockResolvedValue(siteFixture({ measurement: MEASUREMENT }));
      expect(findElement(await htmlElement(), Measurement)).toBeNull();
      await expectMeasurementOff();
    });

    it('renders nothing in draft mode (previews are not counted)', async () => {
      vi.mocked(draftMode).mockResolvedValue({ isEnabled: true } as Awaited<
        ReturnType<typeof draftMode>
      >);
      vi.mocked(getSite).mockResolvedValue(siteFixture({ measurement: MEASUREMENT }));
      expect(findElement(await htmlElement(), Measurement)).toBeNull();
      await expectMeasurementOff();
    });

    it('renders nothing when the shop set no id', async () => {
      vi.mocked(getSite).mockResolvedValue(siteFixture({ measurement: null }));
      expect(findElement(await htmlElement(), Measurement)).toBeNull();
      await expectMeasurementOff();
    });
  });

  describe('naver verification', () => {
    const NAVER_KEY = 'naver-site-verification';
    const params = { params: Promise.resolve({ locale: 'en' }) };

    it('puts the shop code in the naver-site-verification tag', async () => {
      vi.mocked(getSite).mockResolvedValue(siteFixture({ naverVerification: 'a1b2c3d4e5' }));
      const metadata = await generateMetadata(params);
      expect(metadata.verification?.other).toEqual({ [NAVER_KEY]: 'a1b2c3d4e5' });
    });

    it('keeps the tag on a temporary address (the pages stay noindex)', async () => {
      env.indexing = false;
      vi.mocked(getSite).mockResolvedValue(siteFixture({ naverVerification: 'a1b2c3d4e5' }));
      const metadata = await generateMetadata(params);
      expect(metadata.verification?.other).toEqual({ [NAVER_KEY]: 'a1b2c3d4e5' });
      expect(metadata.robots).toEqual({ index: false, follow: false });
    });

    it('renders no tag when the shop set no code', async () => {
      vi.mocked(getSite).mockResolvedValue(siteFixture({ naverVerification: null }));
      const metadata = await generateMetadata(params);
      expect(metadata).not.toHaveProperty('verification');
    });
  });
});
