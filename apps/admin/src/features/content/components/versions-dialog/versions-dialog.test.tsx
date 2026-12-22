import type { ArticleVersion } from '@motorent/contracts/articles';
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

const VERSIONS: ArticleVersion[] = [
  {
    number: 2,
    title: 'Bản hai',
    slug: 'ban-hai',
    publishedAt: '2026-12-20T03:30:00.000Z',
    publishedBy: { id: 'u-owner', displayName: 'Chủ tiệm' },
    live: true,
  },
  {
    number: 1,
    title: 'Bản một',
    slug: 'ban-mot',
    publishedAt: '2026-12-19T03:00:00.000Z',
    publishedBy: { id: 'u-mai', displayName: 'Mai' },
    live: false,
  },
];

const DRAFT = articleFixture([
  translationFixture('vi', { title: 'Bản nháp', slug: 'ban-nhap', revision: 3, status: 'CHANGED' }),
]);

function renderEditor() {
  mswServer.use(
    http.get(apiUrl('/articles/a1'), () => HttpResponse.json(DRAFT)),
    http.get(apiUrl('/articles/a1/translations/vi/versions'), () =>
      HttpResponse.json({ data: VERSIONS }),
    ),
  );
  return renderWithProviders(
    <Routes>
      <Route path="/content/:id" element={<ArticleEditorPage />} />
    </Routes>,
    { route: '/content/a1?tab=vi' },
  );
}

async function openVersions() {
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', { name: text('publish.versions') }));
  return { user, dialog: await screen.findByRole('dialog') };
}

describe('VersionsDialog', () => {
  it('lists the versions with who published them and which one is live', async () => {
    mswServer.use(signedInAs(ownerUser));
    renderEditor();
    const { dialog } = await openVersions();
    const items = await within(dialog).findAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('Bản hai');
    expect(items[0]).toHaveTextContent('Chủ tiệm');
    expect(items[0]).toHaveTextContent(text('versions.live'));
    // The shop's clock (UTC+7): 03:30Z is 10:30 in Da Nang.
    expect(items[0]).toHaveTextContent('10:30');
    expect(items[1]).toHaveTextContent('Mai');
    expect(items[1]).not.toHaveTextContent(text('versions.live'));
  });

  it('leaves out the title line when a version has no title (a model description)', async () => {
    mswServer.use(signedInAs(ownerUser));
    renderEditor();
    mswServer.use(
      http.get(apiUrl('/articles/a1/translations/vi/versions'), () =>
        HttpResponse.json({ data: [{ ...VERSIONS[0]!, title: '' }] }),
      ),
    );
    const { dialog } = await openVersions();
    const [item] = await within(dialog).findAllByRole('listitem');
    const lines = [...item!.querySelectorAll('p')];
    expect(lines).toHaveLength(1);
    expect(lines.every((line) => line.textContent !== '')).toBe(true);
  });

  it('restores a version into the draft', async () => {
    mswServer.use(signedInAs(ownerUser));
    let sent: unknown;
    mswServer.use(
      http.post(apiUrl('/articles/a1/translations/vi/versions/1/restore'), async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(
          articleFixture([
            translationFixture('vi', {
              title: 'Bản một',
              slug: 'ban-mot',
              revision: 4,
              status: 'CHANGED',
            }),
          ]),
        );
      }),
    );
    renderEditor();
    const { user, dialog } = await openVersions();
    const second = (await within(dialog).findAllByRole('listitem'))[1]!;
    await user.click(within(second).getByRole('button', { name: text('versions.restore') }));
    expect(sent).toBeUndefined();
    await user.click(await screen.findByRole('button', { name: text('versions.confirmRestore') }));

    await waitFor(() => expect(screen.getByLabelText(field('title'))).toHaveValue('Bản một'));
    expect(sent).toEqual({ baseRevision: 3 });
    expect(screen.getByLabelText(field('slug'))).toHaveValue('ban-mot');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('warns that typing is replaced, and restores against the saved revision', async () => {
    mswServer.use(signedInAs(ownerUser));
    mswServer.use(
      http.post(apiUrl('/articles/a1/translations/vi/versions/2/restore'), () =>
        HttpResponse.json(
          articleFixture([
            translationFixture('vi', { title: 'Bản hai', slug: 'ban-hai', revision: 4 }),
          ]),
        ),
      ),
    );
    renderEditor();
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(field('title')), ' gõ dở');
    await user.click(screen.getByRole('button', { name: text('publish.versions') }));
    const dialog = await screen.findByRole('dialog');
    const first = (await within(dialog).findAllByRole('listitem'))[0]!;
    await user.click(within(first).getByRole('button', { name: text('versions.restore') }));
    expect(
      await screen.findByText(text('versions.confirmBodyTyping', { number: 2 })),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: text('versions.confirmRestore') }));
    await waitFor(() => expect(screen.getByLabelText(field('title'))).toHaveValue('Bản hai'));
  });

  it('says so when the version cannot be restored', async () => {
    mswServer.use(
      signedInAs(ownerUser),
      http.post(apiUrl('/articles/a1/translations/vi/versions/1/restore'), () =>
        problem(409, 'CONFLICT_SLUG_TAKEN'),
      ),
    );
    renderEditor();
    const { user, dialog } = await openVersions();
    const second = (await within(dialog).findAllByRole('listitem'))[1]!;
    await user.click(within(second).getByRole('button', { name: text('versions.restore') }));
    await user.click(await screen.findByRole('button', { name: text('versions.confirmRestore') }));
    expect(await screen.findByText(translateVi('errors.CONFLICT_SLUG_TAKEN'))).toBeInTheDocument();
    expect(screen.getByLabelText(field('title'))).toHaveValue('Bản nháp');
  });

  it('lets a writer read the versions but not restore them', async () => {
    mswServer.use(signedInAs(writerUser));
    renderEditor();
    const { dialog } = await openVersions();
    expect(await within(dialog).findAllByRole('listitem')).toHaveLength(2);
    expect(within(dialog).queryByRole('button', { name: text('versions.restore') })).toBeNull();
  });
});
