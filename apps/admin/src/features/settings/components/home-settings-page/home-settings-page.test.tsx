import type { Photo } from '@motorent/contracts/photos';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';
import { AppRoutes } from '~/app/app-routes';
import { apiUrl, ownerUser, photoFixture, signedInAs, staffUser } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';

const label = (key: string) => translateVi(`homeSettings.${key}`);
const hero = (id: string, kind: Photo['kind'], hidden = false) =>
  photoFixture({ id, kind, ownerType: 'SHOP', ownerId: 'shop', hidden });

function serve(photos: () => Photo[], hidden: string[] = []) {
  mswServer.use(
    signedInAs(ownerUser),
    http.get(apiUrl('/photos'), () => HttpResponse.json({ data: photos() })),
    http.post(apiUrl('/photos/:id/view'), ({ params }) =>
      HttpResponse.json({ url: `http://127.0.0.1:9090/${String(params.id)}.jpg`, expiresAt: null }),
    ),
    http.post(apiUrl('/photos/:id/hide'), ({ params }) => {
      hidden.push(String(params.id));
      return HttpResponse.json(hero(String(params.id), 'HOME_HERO_WIDE', true));
    }),
  );
}

const block = (name: string) => screen.findByRole('region', { name });

describe('HomeSettingsPage', () => {
  it('shows the newest hero of each screen with its hint, and takes it off the site', async () => {
    const hidden: string[] = [];
    serve(
      () => [
        hero('wide-old', 'HOME_HERO_WIDE', true),
        hero('wide-new', 'HOME_HERO_WIDE', hidden.includes('wide-new')),
        hero('tall-1', 'HOME_HERO_TALL'),
      ],
      hidden,
    );
    renderWithProviders(<AppRoutes />, { route: '/settings/home' });
    const wide = await block('Ảnh hero cho máy tính');
    const tall = await block('Ảnh hero cho điện thoại');
    expect(await within(wide).findByRole('img', { name: label('wide.alt') })).toHaveAttribute(
      'src',
      'http://127.0.0.1:9090/wide-new.jpg',
    );
    expect(await within(tall).findByRole('img', { name: label('tall.alt') })).toHaveAttribute(
      'src',
      'http://127.0.0.1:9090/tall-1.jpg',
    );
    // Where the riders go follows the site's hero: the title takes the left half of the wide photo
    // and the top of the tall one (--hero-photo-focus-wide, the scrim of home-hero.module.css).
    expect(
      within(wide).getByText(
        'Ảnh ngang, cạnh dài tối thiểu 1600 px; người và xe ở nửa bên phải, nửa trái để trống cho tiêu đề; ảnh có mặt người là ảnh công khai trên trang web',
      ),
    ).toBeInTheDocument();
    expect(
      within(tall).getByText(
        'Ảnh dọc, cạnh dài tối thiểu 1600 px; người và xe ở nửa dưới, phần trên để trống cho tiêu đề; ảnh có mặt người là ảnh công khai trên trang web',
      ),
    ).toBeInTheDocument();
    expect(within(wide).getByLabelText(label('upload'))).not.toHaveAttribute('capture');
    expect(screen.queryByText(label('noHero'))).toBeNull();

    const user = userEvent.setup();
    await user.click(within(wide).getByRole('button', { name: 'Gỡ ảnh' }));
    await waitFor(() => expect(hidden).toEqual(['wide-new']));
    await waitFor(() => expect(within(wide).queryByRole('img')).toBeNull());
    expect(within(wide).queryByRole('button', { name: 'Gỡ ảnh' })).toBeNull();
  });

  it("says the hero uses the first bike's photo when there is neither", async () => {
    serve(() => [hero('qr', 'WECHAT_QR')]);
    renderWithProviders(<AppRoutes />, { route: '/settings/home' });
    expect(await screen.findByText(label('noHero'))).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: label('wide.alt') })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Gỡ ảnh' })).toBeNull();
  });

  it('hides the section from staff', async () => {
    mswServer.use(signedInAs(staffUser));
    renderWithProviders(<AppRoutes />, { route: '/settings/home' });
    expect(
      await screen.findByRole('heading', { name: translateVi('forbidden.title') }),
    ).toBeInTheDocument();
  });

  it('is linked from the settings page', async () => {
    mswServer.use(signedInAs(ownerUser));
    renderWithProviders(<AppRoutes />, { route: '/settings' });
    expect(await screen.findByRole('link', { name: /^Trang chủ/ })).toHaveAttribute(
      'href',
      '/settings/home',
    );
  });
});
