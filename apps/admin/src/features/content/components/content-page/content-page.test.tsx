import { screen, within } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';
import { articleListItemFixture } from '~/testing/article-fixtures';
import { apiUrl, problem } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { ContentPage } from './content-page';

const status = (key: string) => translateVi(`content.status.${key}`);
const chip = (locale: string, key: string) =>
  translateVi('content.chip', { locale, status: status(key) });

describe('ContentPage', () => {
  it('lists articles with a chip per language', async () => {
    let kind: string | null = null;
    mswServer.use(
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
    expect(kind).toBe('GUIDE');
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

  it('offers a new article', async () => {
    mswServer.use(http.get(apiUrl('/articles'), () => HttpResponse.json({ data: [] })));
    renderWithProviders(<ContentPage />, { route: '/content' });
    expect(await screen.findByText(translateVi('content.empty'))).toBeInTheDocument();
    expect(screen.getByRole('link', { name: translateVi('content.create') })).toHaveAttribute(
      'href',
      '/content/new',
    );
  });

  it('says why the list could not load', async () => {
    mswServer.use(http.get(apiUrl('/articles'), () => problem(403, 'FORBIDDEN')));
    renderWithProviders(<ContentPage />, { route: '/content' });
    expect(await screen.findByText(translateVi('errors.FORBIDDEN'))).toBeInTheDocument();
  });
});
