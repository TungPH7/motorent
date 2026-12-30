import { screen, within } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PublicArticle, PublicArticleEntry } from '@motorent/contracts/public-articles';
import { apiUrl, articleEntryFixture, articleFixture, siteFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { server } from '~/testing/msw/server';

let draftEnabled = true;
let cookieToken: string | undefined = 'tok';

vi.mock('next/headers', () => ({
  draftMode: () => Promise.resolve({ isEnabled: draftEnabled }),
  cookies: () =>
    Promise.resolve({
      get: (name: string) =>
        name === 'motorent-preview' && cookieToken ? { name, value: cookieToken } : undefined,
    }),
}));
vi.mock('next-intl/server', async () =>
  (await import('~/testing/intl-server-mock')).intlServerMock(),
);
vi.mock('~/features/chat/components/chat-dock/site-chat-dock', () => ({
  SiteChatDock: () => null,
}));
vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock('/guides'),
);
vi.mock('~/components/seo/json-ld', () => ({
  JsonLd: ({ data }: { data: object }) => (
    <script data-testid="json-ld" type="application/ld+json">
      {JSON.stringify(data)}
    </script>
  ),
}));
vi.mock('~/lib/seo/site-page-metadata', () => ({
  sitePageMetadata: (input: { title: string }) => Promise.resolve({ title: input.title }),
}));
vi.mock('~/lib/i18n/metadata-locale', () => ({
  metadataLocale: async (params: Promise<{ locale: string }>) => (await params).locale,
}));

beforeEach(() => {
  vi.resetModules();
  draftEnabled = true;
  cookieToken = 'tok';
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => vi.restoreAllMocks());

const params = (slug: string) => ({ params: Promise.resolve({ locale: 'en', slug }) });
const load = () => import('./page');

interface ApiOptions {
  preview?: 'ok' | '404' | 'down';
  list?: 'ok' | 'down';
  /** Of the live guide. */
  live?: Partial<PublicArticle>;
  /** Listed beside it. */
  others?: PublicArticleEntry[];
}

const useApi = (options: ApiOptions = {}) => {
  const { preview = 'ok', list = 'ok', live = {}, others = [] } = options;
  const { topic = null } = live;
  server.use(
    http.get(apiUrl('/site'), () => HttpResponse.json(siteFixture())),
    http.get(apiUrl('/bike-models'), () => HttpResponse.json({ data: [] })),
    http.get(apiUrl('/articles'), () =>
      list === 'ok'
        ? HttpResponse.json({ data: [articleEntryFixture({ topic }), ...others] })
        : HttpResponse.error(),
    ),
    http.get(apiUrl('/articles/:id/:locale'), () =>
      HttpResponse.json(articleFixture({ title: 'Live title', ...live })),
    ),
    http.get(apiUrl('/article-previews/:token'), () =>
      preview === 'ok'
        ? HttpResponse.json(
            articleFixture({ title: 'Draft title', slug: 'never-published', preview: true }),
          )
        : preview === '404'
          ? new HttpResponse(null, { status: 404 })
          : HttpResponse.error(),
    ),
  );
};

describe('guide page in draft mode', () => {
  it('marks a preview noindex and shows the banner, with no structured data', async () => {
    useApi();
    const { default: Page, generateMetadata } = await load();
    const metadata = await generateMetadata(params('never-published'));
    expect(metadata).toMatchObject({
      title: 'Draft title',
      robots: { index: false, follow: false },
    });
    renderWithIntl(await Page(params('never-published')));
    expect(screen.getByText('Draft title')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Draft preview');
    expect(screen.getByRole('link', { name: 'Exit preview' })).toHaveAttribute(
      'href',
      '/api/preview/exit?path=%2Fen%2Fguides%2Fnever-published',
    );
    expect(screen.queryByTestId('json-ld')).not.toBeInTheDocument();
  });

  it('renders a never-published draft even when the guide list was never read', async () => {
    useApi({ list: 'down' });
    const { default: Page } = await load();
    renderWithIntl(await Page(params('never-published')));
    expect(screen.getByText('Draft title')).toBeInTheDocument();
  });

  it('renders the live article when the preview is for another slug', async () => {
    useApi();
    const { default: Page, generateMetadata } = await load();
    expect(await generateMetadata(params('riding-in-da-nang'))).not.toHaveProperty('robots');
    renderWithIntl(await Page(params('riding-in-da-nang')));
    expect(screen.getByText('Live title')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getAllByTestId('json-ld')).toHaveLength(2);
  });

  it.each(['a 404', 'a failure'] as const)(
    'renders normally when the preview read gives %s',
    async (kind) => {
      useApi({ preview: kind === 'a 404' ? '404' : 'down' });
      const { default: Page } = await load();
      renderWithIntl(await Page(params('riding-in-da-nang')));
      expect(screen.getByText('Live title')).toBeInTheDocument();
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
    },
  );

  it('ignores the cookie when draft mode is off', async () => {
    draftEnabled = false;
    useApi();
    const { default: Page } = await load();
    await expect(Page(params('never-published'))).rejects.toThrow(/NEXT_HTTP_ERROR_FALLBACK;404/);
  });

  it('ignores draft mode without the cookie', async () => {
    cookieToken = undefined;
    useApi();
    const { default: Page } = await load();
    await expect(Page(params('never-published'))).rejects.toThrow(/NEXT_HTTP_ERROR_FALLBACK;404/);
  });

  it.each(['page', 'topics'])(
    'shows the guide whose slug is "%s", the start of other addresses',
    async (slug) => {
      draftEnabled = false;
      useApi();
      server.use(
        http.get(apiUrl('/articles'), () =>
          HttpResponse.json({ data: [articleEntryFixture({ slug })] }),
        ),
      );
      const { default: Page } = await load();
      renderWithIntl(await Page(params(slug)));
      expect(screen.getByText('Live title')).toBeInTheDocument();
    },
  );
});

describe('the structured data of a guide', () => {
  beforeEach(() => {
    draftEnabled = false;
  });
  /** The data of a type, as the page writes it. */
  const data = (type: string): Record<string, unknown> => {
    const found = screen
      .getAllByTestId('json-ld')
      .map((script) => JSON.parse(script.textContent ?? '') as Record<string, unknown>)
      .find((one) => one['@type'] === type);
    if (!found) throw new Error(`no ${type}`);
    return found;
  };
  const show = async () => {
    const { default: Page } = await load();
    renderWithIntl(await Page(params('riding-in-da-nang')));
  };

  it('dates the posting by the days the page shows, and names its author', async () => {
    useApi({
      live: {
        authorName: 'Made-up Rider',
        publishedAt: '2026-12-28T03:00:00.000Z',
        firstPublishedAt: '2026-12-01T03:00:00.000Z',
      },
      others: [articleEntryFixture({ id: 'about', kind: 'PAGE', page: 'ABOUT', slug: '' })],
    });
    await show();
    const post = data('BlogPosting');
    expect(post.dateModified).toBe(screen.getByText(/^Updated /).getAttribute('datetime'));
    expect(post).toMatchObject({
      headline: 'Live title',
      description: 'What to know before you ride.',
      author: {
        '@type': 'Person',
        name: 'Made-up Rider',
        url: 'https://site.test/en/about',
      },
      publisher: { '@type': 'Organization', name: 'Tiệm Thử' },
      datePublished: '2026-12-01T03:00:00.000Z',
      dateModified: '2026-12-28T03:00:00.000Z',
      inLanguage: 'en',
      mainEntityOfPage: { '@id': 'https://site.test/en/guides/riding-in-da-nang' },
    });
    expect(screen.getByRole('link', { name: 'Made-up Rider' })).toHaveAttribute('href', '/about');
  });

  it('has the shop as the author when none is named, as the page does', async () => {
    useApi();
    await show();
    expect(data('BlogPosting').author).toMatchObject({
      '@type': 'Organization',
      name: 'Tiệm Thử',
    });
    expect(screen.getByText(/^By Tiệm Thử/)).toBeInTheDocument();
  });

  it('has the page’s own breadcrumb, then the guide', async () => {
    useApi({ live: { topic: 'ROAD_TRIPS' } });
    await show();
    const seen = within(screen.getByRole('navigation', { name: 'Breadcrumb' }))
      .getAllByRole('link')
      .map((link) => [link.textContent, link.getAttribute('href')]);
    expect(seen).toEqual([
      ['Home', '/'],
      ['Travel guides', '/guides'],
      ['Road trips', '/guides/topics/road-trips'],
    ]);
    const list = data('BreadcrumbList').itemListElement as { name: string; item: string }[];
    expect(list.map(({ name, item }) => [name, item])).toEqual([
      ...seen.map(([name, path]) => [name, `https://site.test/en${path === '/' ? '' : path}`]),
      ['Live title', 'https://site.test/en/guides/riding-in-da-nang'],
    ]);
  });

  it('leads to the other guides of its language', async () => {
    const other = (id: string, locale: 'en' | 'vi') =>
      articleEntryFixture({ id, slug: id, title: `Guide ${id}`, locale, topic: 'ROAD_TRIPS' });
    useApi({
      live: { topic: 'ROAD_TRIPS' },
      others: [other('one', 'en'), other('hai', 'vi')],
    });
    await show();
    const more = screen.getByRole('region', { name: 'More road trips' });
    expect(within(more).getByRole('link', { name: 'Guide one' })).toBeInTheDocument();
    expect(more).not.toHaveTextContent('Guide hai');
  });
});

describe('a draft whose topic has no page yet', () => {
  it('does not lead there', async () => {
    useApi();
    server.use(
      http.get(apiUrl('/article-previews/:token'), () =>
        HttpResponse.json(
          articleFixture({ slug: 'never-published', preview: true, topic: 'FOOD_OUT' }),
        ),
      ),
    );
    const { default: Page } = await load();
    renderWithIntl(await Page(params('never-published')));
    expect(screen.queryByRole('link', { name: 'Food and going out' })).not.toBeInTheDocument();
  });
});
