import { screen } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { articleEntryFixture, articleFixture, apiUrl } from '~/testing/msw/public-api';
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
vi.mock('~/features/articles/components/guide-page/guide-page', () => ({
  GuidePage: ({ article }: { article: { title: string } }) => <main>{article.title}</main>,
}));
vi.mock('~/components/seo/json-ld', () => ({
  JsonLd: () => <script data-testid="json-ld" />,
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

const useApi = (options: { preview?: 'ok' | '404' | 'down'; list?: 'ok' | 'down' } = {}) => {
  const { preview = 'ok', list = 'ok' } = options;
  server.use(
    http.get(apiUrl('/articles'), () =>
      list === 'ok' ? HttpResponse.json({ data: [articleEntryFixture()] }) : HttpResponse.error(),
    ),
    http.get(apiUrl('/articles/:id/:locale'), () =>
      HttpResponse.json(articleFixture({ title: 'Live title' })),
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
    expect(screen.getByTestId('json-ld')).toBeInTheDocument();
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
