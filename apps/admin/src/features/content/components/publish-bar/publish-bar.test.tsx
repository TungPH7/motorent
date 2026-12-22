import type { Article } from '@motorent/contracts/articles';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { articleFixture, translationFixture } from '~/testing/article-fixtures';
import { apiUrl, ownerUser, problem, signedInAs, writerUser } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { ArticleEditorPage } from '../article-editor-page/article-editor-page';

const text = (key: string, values?: Record<string, string | number>) =>
  translateVi(`content.${key}`, values);
const field = (key: string) => text(`fields.${key}`);
const button = (name: string) => screen.findByRole('button', { name });

const LIVE = { number: 1, slug: 'tieu-de-vi', publishedAt: '2026-12-20T03:00:00.000Z' };

function renderEditor(article: Article, route = '/content/a1?tab=vi') {
  mswServer.use(http.get(apiUrl('/articles/a1'), () => HttpResponse.json(article)));
  return renderWithProviders(
    <Routes>
      <Route path="/content/:id" element={<ArticleEditorPage />} />
    </Routes>,
    { route },
  );
}

const DRAFT = articleFixture([
  translationFixture('vi', { title: 'Tiêu đề vi', slug: 'tieu-de-vi', revision: 3 }),
  translationFixture('en', { revision: 2 }),
]);

describe('PublishBar', () => {
  it('publishes and shows the live chip', async () => {
    mswServer.use(signedInAs(ownerUser));
    let sent: unknown;
    mswServer.use(
      http.post(apiUrl('/articles/a1/translations/vi/publish'), async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(
          articleFixture([
            translationFixture('vi', {
              title: 'Tiêu đề vi',
              slug: 'tieu-de-vi',
              revision: 3,
              status: 'PUBLISHED',
              live: LIVE,
            }),
            DRAFT.translations[1]!,
          ]),
        );
      }),
    );
    renderEditor(DRAFT);
    const user = userEvent.setup();
    expect(await screen.findByRole('tab', { name: /^vi · Nháp/ })).toBeInTheDocument();
    await user.click(await button(text('publish.publish')));

    expect(await screen.findByRole('tab', { name: /^vi · Đã đăng/ })).toBeInTheDocument();
    expect(sent).toEqual({ revision: 3 });
    // Published: "Đăng" gives way to taking it off the web.
    expect(screen.queryByRole('button', { name: text('publish.publish') })).toBeNull();
    expect(screen.getByRole('button', { name: text('publish.unpublish') })).toBeInTheDocument();
  });

  it('saves the typing first and publishes the revision that save returned', async () => {
    mswServer.use(signedInAs(ownerUser));
    const calls: string[] = [];
    mswServer.use(
      http.put(apiUrl('/articles/a1/translations/vi'), async ({ request }) => {
        const body = (await request.json()) as { baseRevision: number; title: string };
        calls.push(`PUT ${String(body.baseRevision)} ${body.title}`);
        return HttpResponse.json(
          articleFixture([
            translationFixture('vi', { title: body.title, slug: 'tieu-de-vi', revision: 4 }),
          ]),
        );
      }),
      http.post(apiUrl('/articles/a1/translations/vi/publish'), async ({ request }) => {
        calls.push(`POST ${JSON.stringify(await request.json())}`);
        return HttpResponse.json(
          articleFixture([
            translationFixture('vi', { revision: 4, status: 'PUBLISHED', live: LIVE }),
          ]),
        );
      }),
    );
    renderEditor(DRAFT);
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(field('title')), ' sửa');
    await user.click(await button(text('publish.publish')));

    await waitFor(() => expect(calls).toHaveLength(2));
    expect(calls).toEqual(['PUT 3 Tiêu đề vi sửa', 'POST {"revision":4}']);
  });

  it('does not publish when the save before it fails', async () => {
    mswServer.use(signedInAs(ownerUser));
    let published = false;
    mswServer.use(
      http.put(apiUrl('/articles/a1/translations/vi'), () => problem(409, 'ARTICLE_CHANGED')),
      http.post(apiUrl('/articles/a1/translations/vi/publish'), () => {
        published = true;
        return problem(500, 'UNKNOWN');
      }),
    );
    renderEditor(DRAFT);
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(field('title')), ' sửa');
    await user.click(await button(text('publish.publish')));

    expect(await screen.findByText(text('changed.title'))).toBeInTheDocument();
    expect(published).toBe(false);
  });

  it('shows why a tab cannot be published', async () => {
    mswServer.use(
      signedInAs(ownerUser),
      http.post(apiUrl('/articles/a1/translations/vi/publish'), () =>
        problem(422, 'ARTICLE_NOT_PUBLISHABLE', {
          errors: [
            { field: 'description', message: 'REQUIRED' },
            { field: 'body', message: 'PHOTO_MISSING' },
            { field: 'slug', message: 'CONFLICT_SLUG_TAKEN' },
          ],
        }),
      ),
    );
    renderEditor(DRAFT);
    const user = userEvent.setup();
    await user.click(await button(text('publish.publish')));

    expect(await screen.findByText(translateVi('errors.ARTICLE_NOT_PUBLISHABLE'))).toBeVisible();
    expect(screen.getByLabelText(field('description'))).toHaveAccessibleDescription(
      text('problems.description.REQUIRED'),
    );
    expect(screen.getByText(text('problems.body.PHOTO_MISSING'))).toBeInTheDocument();
    expect(screen.getByLabelText(field('slug'))).toHaveAccessibleDescription(
      translateVi('errors.CONFLICT_SLUG_TAKEN'),
    );
    // The tab did not change state.
    expect(screen.getByRole('tab', { name: /^vi · Nháp/ })).toBeInTheDocument();

    // Typing in a field takes its message away.
    await user.type(screen.getByLabelText(field('description')), 'x');
    expect(screen.queryByText(text('problems.description.REQUIRED'))).toBeNull();
  });

  it('offers "Đăng" on a published tab only while it holds typing', async () => {
    mswServer.use(signedInAs(ownerUser));
    renderEditor(
      articleFixture([translationFixture('vi', { revision: 3, status: 'PUBLISHED', live: LIVE })]),
    );
    const user = userEvent.setup();
    const title = await screen.findByLabelText(field('title'));
    expect(screen.queryByRole('button', { name: text('publish.publish') })).toBeNull();
    await user.type(title, ' sửa');
    expect(await button(text('publish.publish'))).toBeEnabled();
  });

  it('takes a tab off the web after asking, and keeps the draft', async () => {
    mswServer.use(signedInAs(ownerUser));
    let unpublished = 0;
    const published = articleFixture([
      translationFixture('vi', { revision: 3, status: 'PUBLISHED', live: LIVE }),
    ]);
    mswServer.use(
      http.post(apiUrl('/articles/a1/translations/vi/unpublish'), () => {
        unpublished += 1;
        return HttpResponse.json(
          articleFixture([translationFixture('vi', { revision: 3, status: 'DRAFT', live: null })]),
        );
      }),
    );
    renderEditor(published);
    const user = userEvent.setup();
    await user.click(await button(text('publish.unpublish')));
    const dialog = await screen.findByRole('dialog');
    expect(unpublished).toBe(0);
    await user.click(
      within(dialog).getByRole('button', { name: text('publish.unpublishDialog.confirm') }),
    );

    expect(await screen.findByRole('tab', { name: /^vi · Nháp/ })).toBeInTheDocument();
    expect(unpublished).toBe(1);
    expect(screen.getByRole('button', { name: text('publish.publish') })).toBeInTheDocument();
  });

  it('dismisses the stale label', async () => {
    mswServer.use(signedInAs(ownerUser));
    let dismissed = 0;
    const stale = articleFixture([
      translationFixture('vi', { revision: 5 }),
      translationFixture('en', { revision: 2, stale: true }),
    ]);
    mswServer.use(
      http.post(apiUrl('/articles/a1/translations/en/dismiss-stale'), () => {
        dismissed += 1;
        return HttpResponse.json(
          articleFixture([
            translationFixture('vi', { revision: 5 }),
            translationFixture('en', { revision: 2, stale: false }),
          ]),
        );
      }),
    );
    renderEditor(stale, '/content/a1?tab=en');
    const user = userEvent.setup();
    const panel = () => within(screen.getByRole('tabpanel'));
    await screen.findByLabelText(field('title'));
    expect(await panel().findByText(text('staleLabel'))).toBeInTheDocument();
    await user.click(await button(text('publish.dismissStale')));

    await waitFor(() => expect(panel().queryByText(text('staleLabel'))).toBeNull());
    expect(dismissed).toBe(1);
    expect(screen.queryByRole('button', { name: text('publish.dismissStale') })).toBeNull();
  });

  it('hides publishing from a writer', async () => {
    mswServer.use(signedInAs(writerUser));
    renderEditor(
      articleFixture([translationFixture('vi', { revision: 3, status: 'PUBLISHED', live: LIVE })]),
    );
    expect(await screen.findByText(text('publish.writerNote'))).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: text('publish.publish') })).toBeNull();
    expect(screen.queryByRole('button', { name: text('publish.unpublish') })).toBeNull();
    expect(screen.queryByRole('button', { name: text('publish.dismissStale') })).toBeNull();
    // Writers may read the versions.
    expect(screen.getByRole('button', { name: text('publish.versions') })).toBeInTheDocument();
  });
});
