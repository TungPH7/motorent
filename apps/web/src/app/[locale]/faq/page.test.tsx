import type { ArticleBlock } from '@motorent/contracts/article-body';
import type { PublicArticle } from '@motorent/contracts/public-articles';
import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getArticleEntries, loadPageOrPreview } from '~/lib/api/articles-data';
import { articleEntryFixture, articleFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import Page, { generateMetadata } from './page';

vi.mock('next-intl/server', async () =>
  (await import('~/testing/intl-server-mock')).intlServerMock(),
);
vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock('/faq'),
);
vi.mock('~/lib/api/articles-data', () => ({
  loadPageOrPreview: vi.fn(),
  getArticleEntries: vi.fn(),
}));
vi.mock('~/features/chat/components/chat-dock/site-chat-dock', () => ({
  SiteChatDock: () => null,
}));
vi.mock('~/components/seo/json-ld', () => ({
  JsonLd: ({ data }: { data: unknown }) => (
    <script data-testid="json-ld" data-json={JSON.stringify(data)} />
  ),
}));
vi.mock('~/lib/seo/site-page-metadata', () => ({
  sitePageMetadata: (input: Record<string, unknown>) => Promise.resolve(input),
}));
vi.mock('~/lib/i18n/metadata-locale', () => ({
  metadataLocale: async (params: Promise<{ locale: string }>) => (await params).locale,
}));

const params = { params: Promise.resolve({ locale: 'en' }) };
const heading = (value: string): ArticleBlock => ({
  type: 'heading',
  attrs: { level: 2 },
  content: [{ type: 'text', text: value }],
});

const faq = (overrides: Partial<PublicArticle> = {}) =>
  articleFixture({
    kind: 'PAGE',
    page: 'FAQ',
    slug: '',
    title: 'Questions',
    body: {
      type: 'doc',
      content: [
        heading('Q1'),
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'It costs ' },
            { type: 'shopValue', attrs: { key: 'MODEL_DAY', modelId: 'm1' } },
            { type: 'text', text: ' a day.' },
          ],
        },
        heading('Q2'),
      ],
    },
    shopValues: { 'MODEL_DAY:m1': { type: 'VND', amount: 150_000 } },
    ...overrides,
  });

const jsonLd = () =>
  screen
    .queryAllByTestId('json-ld')
    .map((node) => JSON.parse(node.getAttribute('data-json') ?? 'null') as Record<string, unknown>);

beforeEach(() => {
  vi.mocked(loadPageOrPreview).mockResolvedValue(faq());
  vi.mocked(getArticleEntries).mockResolvedValue([
    articleEntryFixture({ kind: 'PAGE', page: 'FAQ', slug: '', alternates: {} }),
  ]);
});

describe('faq page', () => {
  it('shows every question, and tells search engines only the ones that have an answer', async () => {
    const { container } = renderWithIntl(await Page(params));
    expect(container.querySelectorAll('details')).toHaveLength(2);
    expect(screen.getByRole('heading', { level: 2, name: 'Q2' })).toBeInTheDocument();
    const faqPage = jsonLd().find((data) => data['@type'] === 'FAQPage');
    expect(faqPage?.mainEntity).toEqual([
      {
        '@type': 'Question',
        name: 'Q1',
        acceptedAnswer: { '@type': 'Answer', text: 'It costs 150.000\u00a0₫ a day.' },
      },
    ]);
    expect(jsonLd().some((data) => data['@type'] === 'BreadcrumbList')).toBe(true);
  });

  it('emits no FAQPage when no question has an answer', async () => {
    vi.mocked(loadPageOrPreview).mockResolvedValue(
      faq({ body: { type: 'doc', content: [heading('Q1'), heading('Q2')] } }),
    );
    renderWithIntl(await Page(params));
    expect(jsonLd().some((data) => data['@type'] === 'FAQPage')).toBe(false);
    expect(jsonLd().some((data) => data['@type'] === 'BreadcrumbList')).toBe(true);
  });

  it('answers 404 when the page is not published in the language', async () => {
    vi.mocked(loadPageOrPreview).mockResolvedValue(null);
    await expect(Page(params)).rejects.toThrow(/NEXT_HTTP_ERROR_FALLBACK;404/);
    expect(await generateMetadata(params)).toEqual({});
  });

  it('takes its metadata from the article, with the languages it is published in', async () => {
    expect(await generateMetadata(params)).toMatchObject({
      path: '/faq',
      title: 'Questions',
      languagePaths: { en: '/faq' },
    });
  });

  it('marks a draft noindex, with the banner and no structured data at all', async () => {
    vi.mocked(loadPageOrPreview).mockResolvedValue(faq({ preview: true }));
    expect(await generateMetadata(params)).toMatchObject({
      robots: { index: false, follow: false },
    });
    renderWithIntl(await Page(params));
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(jsonLd()).toEqual([]);
  });
});
