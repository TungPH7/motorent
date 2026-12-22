import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { articleEntryFixture, articleFixture, siteFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { getArticleEntries, loadPageOrPreview } from '~/lib/api/articles-data';
import Page, { generateMetadata } from './page';

vi.mock('next-intl/server', async () =>
  (await import('~/testing/intl-server-mock')).intlServerMock(),
);
vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock('/privacy'),
);
vi.mock('~/lib/api/articles-data', () => ({
  loadPageOrPreview: vi.fn(),
  getArticleEntries: vi.fn(),
}));
vi.mock('~/lib/api/site-data', () => ({ getSite: () => Promise.resolve(siteFixture()) }));
vi.mock('~/features/chat/components/chat-dock/site-chat-dock', () => ({
  SiteChatDock: () => null,
}));
vi.mock('~/components/seo/json-ld', () => ({ JsonLd: () => null }));
vi.mock('~/lib/seo/site-page-metadata', () => ({
  sitePageMetadata: (input: Record<string, unknown>) => Promise.resolve(input),
}));
vi.mock('~/lib/i18n/metadata-locale', () => ({
  metadataLocale: async (params: Promise<{ locale: string }>) => (await params).locale,
}));

const params = { params: Promise.resolve({ locale: 'en' }) };
const cms = articleFixture({
  kind: 'PAGE',
  page: 'PRIVACY',
  slug: '',
  title: 'Our privacy promise',
  description: 'What we keep.',
});

beforeEach(() => {
  vi.mocked(getArticleEntries).mockResolvedValue([
    articleEntryFixture({ kind: 'PAGE', page: 'PRIVACY', slug: '', alternates: {} }),
  ]);
});

describe('privacy page', () => {
  it('shows the CMS article when there is one', async () => {
    vi.mocked(loadPageOrPreview).mockResolvedValue(cms);
    renderWithIntl(await Page(params));
    expect(
      screen.getByRole('heading', { level: 1, name: 'Our privacy promise' }),
    ).toBeInTheDocument();
    expect(await generateMetadata(params)).toMatchObject({
      title: 'Our privacy promise',
      description: 'What we keep.',
    });
  });

  it('falls back to the built-in page, and its own metadata, when there is none', async () => {
    vi.mocked(loadPageOrPreview).mockResolvedValue(null);
    renderWithIntl(await Page(params));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Privacy');
    expect(await generateMetadata(params)).toMatchObject({
      path: '/privacy',
      title: 'Privacy',
    });
  });
});
