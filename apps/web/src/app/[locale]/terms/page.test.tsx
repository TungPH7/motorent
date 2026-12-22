import type { PublicArticle } from '@motorent/contracts/public-articles';
import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { articleFixture, articleEntryFixture, siteFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { getArticleEntries, loadPageOrPreview } from '~/lib/api/articles-data';
import Page, { generateMetadata } from './page';

vi.mock('next-intl/server', async () =>
  (await import('~/testing/intl-server-mock')).intlServerMock(),
);
vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock('/terms'),
);
vi.mock('~/lib/api/articles-data', () => ({
  loadPageOrPreview: vi.fn(),
  getArticleEntries: vi.fn(),
}));
vi.mock('~/lib/api/site-data', () => ({ getSite: () => Promise.resolve(siteFixture()) }));
vi.mock('~/features/chat/components/chat-dock/site-chat-dock', () => ({
  SiteChatDock: () => null,
}));
vi.mock('~/components/seo/json-ld', () => ({
  JsonLd: () => <script data-testid="json-ld" />,
}));
vi.mock('~/lib/seo/site-page-metadata', () => ({
  sitePageMetadata: (input: Record<string, unknown>) => Promise.resolve(input),
}));
vi.mock('~/lib/i18n/metadata-locale', () => ({
  metadataLocale: async (params: Promise<{ locale: string }>) => (await params).locale,
}));

const params = (locale = 'en') => ({ params: Promise.resolve({ locale }) });
const terms = (overrides: Partial<PublicArticle> = {}) =>
  articleFixture({ kind: 'PAGE', page: 'TERMS', slug: '', title: 'Rental terms', ...overrides });

beforeEach(() => {
  vi.mocked(loadPageOrPreview).mockResolvedValue(terms());
  vi.mocked(getArticleEntries).mockResolvedValue([
    articleEntryFixture({ kind: 'PAGE', page: 'TERMS', slug: '', alternates: {} }),
  ]);
});

describe('terms page', () => {
  it('says the contract signed at the shop is the bilingual one, between the title and the body', async () => {
    renderWithIntl(await Page(params()));
    expect(screen.getByRole('heading', { level: 1, name: 'Rental terms' })).toBeInTheDocument();
    const note = screen.getByText(
      'The contract you sign at the shop is the bilingual Vietnamese–English version.',
    );
    expect(
      note.compareDocumentPosition(screen.getByText('Hi')) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.getByTestId('json-ld')).toBeInTheDocument();
  });

  it('writes the note in the language of the page', async () => {
    vi.mocked(loadPageOrPreview).mockResolvedValue(terms({ locale: 'vi' }));
    renderWithIntl(await Page(params('vi')), { locale: 'vi' });
    expect(screen.getByText('Bản bạn ký tại tiệm là bản song ngữ Việt–Anh.')).toBeInTheDocument();
  });

  it('answers 404 when the page is not published in the language', async () => {
    vi.mocked(loadPageOrPreview).mockResolvedValue(null);
    await expect(Page(params())).rejects.toThrow(/NEXT_HTTP_ERROR_FALLBACK;404/);
    expect(await generateMetadata(params())).toEqual({});
  });

  it('takes its metadata from the article, with the languages it is published in', async () => {
    expect(await generateMetadata(params())).toMatchObject({
      path: '/terms',
      title: 'Rental terms',
      languagePaths: { en: '/terms' },
    });
  });

  it('marks a draft noindex, with no structured data', async () => {
    vi.mocked(loadPageOrPreview).mockResolvedValue(terms({ preview: true }));
    expect(await generateMetadata(params())).toMatchObject({
      robots: { index: false, follow: false },
    });
    renderWithIntl(await Page(params()));
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.queryByTestId('json-ld')).not.toBeInTheDocument();
  });
});
