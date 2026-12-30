import type * as ReactDom from 'react-dom';
import { preload } from 'react-dom';
import { describe, expect, it, vi } from 'vitest';
import { getBikeModels, getSite } from '~/lib/api/site-data';
import Page from './page';

vi.mock('react-dom', async (importOriginal) => ({
  ...(await importOriginal<typeof ReactDom>()),
  preload: vi.fn(),
}));
vi.mock('next-intl/server', async () =>
  (await import('~/testing/intl-server-mock')).intlServerMock(),
);
vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock('/prices'),
);
vi.mock('~/lib/api/site-data', () => ({ getBikeModels: vi.fn(), getSite: vi.fn() }));
vi.mock('~/lib/seo/site-page-metadata', () => ({ sitePageMetadata: vi.fn() }));
vi.mock('~/lib/i18n/metadata-locale', () => ({ metadataLocale: vi.fn() }));
vi.mock('~/features/chat/components/chat-dock/site-chat-dock', () => ({
  SiteChatDock: () => null,
}));

describe('the prices page', () => {
  // React sends the preloads with the first bytes: one asked for later is lost.
  it('asks for the digits of the leaves before the bikes have come', () => {
    const never = new Promise<never>(() => undefined);
    vi.mocked(getBikeModels).mockReturnValue(never);
    vi.mocked(getSite).mockReturnValue(never);
    void Page({ params: Promise.resolve({ locale: 'en' }) });
    expect(preload).toHaveBeenCalledExactlyOnceWith(
      expect.stringMatching(/google-sans-flex-sign-digits.*\.woff2$/),
      { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' },
    );
  });
});
