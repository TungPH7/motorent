import { SITE_PAGES } from '@motorent/contracts/articles';
import { screen, within } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';
import { articleListItemFixture, articleTargetsFixture } from '~/testing/article-fixtures';
import { apiUrl, problem } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { ContentPage } from './content-page';

const status = (key: string) => translateVi(`content.status.${key}`);
const chip = (locale: string, key: string) =>
  translateVi('content.chip', { locale, status: status(key) });
const section = (key: string) =>
  screen.getByRole('region', { name: translateVi(`content.sections.${key}`) });

/** Both reads of the screen; each test overrides what it cares about. */
function serve(
  items: ReturnType<typeof articleListItemFixture>[],
  targets = articleTargetsFixture(),
) {
  mswServer.use(
    http.get(apiUrl('/articles/targets'), () => HttpResponse.json(targets)),
    http.get(apiUrl('/articles'), () => HttpResponse.json({ data: items })),
  );
}

describe('ContentPage', () => {
  it('lists the guides with a chip per language', async () => {
    let kind: string | null = null;
    mswServer.use(
      http.get(apiUrl('/articles/targets'), () => HttpResponse.json(articleTargetsFixture())),
      http.get(apiUrl('/articles'), ({ request }) => {
        kind = new URL(request.url).searchParams.get('kind');
        return HttpResponse.json({
          data: [
            articleListItemFixture({
              id: 'a1',
              title: 'Thuê xe máy ở Đà Nẵng',
              tabs: [
                { locale: 'vi', status: 'PUBLISHED', stale: false },
                { locale: 'en', status: 'DRAFT', stale: true },
                { locale: 'fr', status: 'CHANGED', stale: false },
              ],
            }),
          ],
        });
      }),
    );
    renderWithProviders(<ContentPage />, { route: '/content' });

    const link = await screen.findByRole('link', { name: /Thuê xe máy ở Đà Nẵng/ });
    // The list holds every kind: the guides are picked out by what each item says it is.
    expect(kind).toBeNull();
    expect(within(section('guides')).getByRole('link', { name: /Thuê xe máy/ })).toBe(link);
    expect(link).toHaveAttribute('href', '/content/a1');
    expect(within(link).getByText(translateVi('content.kinds.GUIDE'))).toBeInTheDocument();
    expect(within(link).getByText(chip('vi', 'PUBLISHED'))).toBeInTheDocument();
    expect(within(link).getByText(chip('en', 'DRAFT'))).toBeInTheDocument();
    expect(within(link).getByText(chip('fr', 'CHANGED'))).toBeInTheDocument();
    for (const locale of ['ko', 'zh', 'ja']) {
      expect(within(link).getByText(chip(locale, 'NONE'))).toBeInTheDocument();
    }
    // The red dot is never the only signal: the stale tab also says so in words.
    expect(within(link).getAllByText(translateVi('content.staleHint'))).toHaveLength(1);
  });

  it('offers a new guide', async () => {
    serve([]);
    renderWithProviders(<ContentPage />, { route: '/content' });
    expect(await screen.findByText(translateVi('content.empty'))).toBeInTheDocument();
    expect(screen.getByRole('link', { name: translateVi('content.writeGuide') })).toHaveAttribute(
      'href',
      '/content/new',
    );
  });

  it('shows the three sections', async () => {
    serve(
      [
        articleListItemFixture({
          id: 'p-about',
          target: { kind: 'PAGE', page: 'ABOUT' },
          title: 'Về chúng tôi',
          tabs: [{ locale: 'vi', status: 'PUBLISHED', stale: false }],
        }),
        articleListItemFixture({
          id: 'g1',
          title: 'Cẩm nang Hội An',
        }),
        articleListItemFixture({
          id: 'a-old',
          target: { kind: 'MODEL', modelId: 'm-old' },
          modelName: 'Honda Wave',
          title: 'Tiêu đề không được dùng',
          tabs: [{ locale: 'vi', status: 'DRAFT', stale: false }],
        }),
      ],
      articleTargetsFixture({
        pages: SITE_PAGES.map((page) => ({ page, articleId: page === 'ABOUT' ? 'p-about' : null })),
        models: [
          { modelId: 'm1', name: 'Honda Lead', retired: false, articleId: null },
          { modelId: 'm-old', name: 'Honda Wave', retired: true, articleId: 'a-old' },
        ],
      }),
    );
    renderWithProviders(<ContentPage />, { route: '/content' });

    const pages = within(
      await screen.findByRole('region', { name: translateVi('content.sections.pages') }),
    );
    const rows = pages.getAllByRole('link');
    expect(rows.map((row) => row.getAttribute('href'))).toEqual([
      '/content/p-about',
      '/content/new?page=CONTACT',
      '/content/new?page=FAQ',
      '/content/new?page=TERMS',
      '/content/new?page=PRIVACY',
    ]);
    SITE_PAGES.forEach((page, index) => {
      expect(
        within(rows[index] as HTMLElement).getByText(translateVi(`content.pages.${page}`)),
      ).toBeInTheDocument();
    });
    expect(within(rows[0] as HTMLElement).getByText(chip('vi', 'PUBLISHED'))).toBeInTheDocument();
    expect(
      within(rows[1] as HTMLElement).getByText(translateVi('content.notWritten')),
    ).toBeInTheDocument();

    const models = within(section('models'));
    const [lead, wave] = models.getAllByRole('link');
    expect(lead).toHaveAttribute('href', '/content/new?model=m1');
    expect(within(lead as HTMLElement).getByText('Honda Lead')).toBeInTheDocument();
    expect(
      within(lead as HTMLElement).getByText(translateVi('content.notWritten')),
    ).toBeInTheDocument();
    expect(within(lead as HTMLElement).queryByText(translateVi('content.retired'))).toBeNull();
    // The row is named by the model, never by the article's own title; a retired model says so.
    expect(wave).toHaveAttribute('href', '/content/a-old');
    expect(within(wave as HTMLElement).getByText('Honda Wave')).toBeInTheDocument();
    expect(
      within(wave as HTMLElement).getByText(translateVi('content.retired')),
    ).toBeInTheDocument();
    expect(screen.queryByText('Tiêu đề không được dùng')).toBeNull();

    // A page or a model description is not a guide.
    const guides = within(section('guides'));
    // The guides section has its own link to write one, and the one guide.
    expect(guides.getAllByRole('link')).toHaveLength(2);
    expect(guides.getByText('Cẩm nang Hội An')).toBeInTheDocument();
    expect(screen.queryByText('Về chúng tôi')).toBeNull();
  });

  it('says why the list could not load', async () => {
    mswServer.use(
      http.get(apiUrl('/articles/targets'), () => HttpResponse.json(articleTargetsFixture())),
      http.get(apiUrl('/articles'), () => problem(403, 'FORBIDDEN')),
    );
    renderWithProviders(<ContentPage />, { route: '/content' });
    expect(await screen.findByText(translateVi('errors.FORBIDDEN'))).toBeInTheDocument();
  });
});
