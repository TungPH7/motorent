import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { LocationProbe } from '~/testing/location-probe';
import { apiUrl, bikeModelFixture, problem } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { BikeModelFormPage } from './bike-model-form-page';

function renderAt(route: string) {
  return renderWithProviders(
    <Routes>
      <Route path="/fleet/models/new" element={<BikeModelFormPage />} />
      <Route path="/fleet/models/:id" element={<BikeModelFormPage />} />
      <Route path="/fleet" element={<LocationProbe />} />
    </Routes>,
    { route },
  );
}

const label = (key: string) => translateVi(`fleet.${key}`);

describe('BikeModelFormPage', () => {
  it('fills the slug from the name and keeps one typed', async () => {
    mswServer.use(
      http.get(apiUrl('/fleet'), () => HttpResponse.json({ bikeModels: [], vehicles: [] })),
    );
    renderAt('/fleet/models/new');
    const user = userEvent.setup();
    const name = await screen.findByLabelText(label('name'));
    const slug = screen.getByLabelText(label('slug'));
    await user.type(name, 'Xe điện Đà Nẵng');
    expect(slug).toHaveValue('xe-dien-da-nang');
    await user.clear(slug);
    await user.type(slug, 'evo-moi');
    await user.type(name, ' 2');
    expect(slug).toHaveValue('evo-moi');
  });

  it("keeps a saved model's slug when its name changes", async () => {
    mswServer.use(
      http.get(apiUrl('/fleet'), () =>
        HttpResponse.json({ bikeModels: [bikeModelFixture({ id: 'm1' })], vehicles: [] }),
      ),
    );
    renderAt('/fleet/models/m1');
    const user = userEvent.setup();
    const name = await screen.findByLabelText(label('name'));
    await user.type(name, ' Mới');
    expect(screen.getByLabelText(label('slug'))).toHaveValue(bikeModelFixture().slug);
  });

  it('asks electric models for watts and range instead of cc, and sends the model', async () => {
    let sent: unknown;
    mswServer.use(
      http.get(apiUrl('/fleet'), () => HttpResponse.json({ bikeModels: [], vehicles: [] })),
      http.post(apiUrl('/bike-models'), async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(bikeModelFixture(sent as object), { status: 201 });
      }),
    );
    renderAt('/fleet/models/new');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(label('name')), 'VinFast Evo');
    expect(screen.getByLabelText(label('engineCc'))).toBeInTheDocument();
    expect(screen.queryByLabelText(label('motorWatts'))).toBeNull();

    await user.selectOptions(screen.getByLabelText(label('type')), 'ELECTRIC');
    expect(screen.queryByLabelText(label('engineCc'))).toBeNull();
    await user.type(screen.getByLabelText(label('motorWatts')), '1500');
    await user.type(screen.getByLabelText(label('rangeKm')), '80');
    await user.type(screen.getByLabelText(label('dayVnd')), '120000');
    await user.type(screen.getByLabelText(label('weekVnd')), '700000');
    await user.type(screen.getByLabelText(label('monthVnd')), '2000000');
    await user.type(screen.getByLabelText(label('hourVnd')), '25000');
    await user.type(screen.getByLabelText(label('depositVnd')), '1500000');
    await user.click(screen.getByRole('button', { name: translateVi('common.save') }));

    expect(await screen.findByTestId('location')).toHaveTextContent('/fleet');
    expect(sent).toEqual({
      name: 'VinFast Evo',
      slug: 'vinfast-evo',
      type: 'ELECTRIC',
      licenseClass: 'A1',
      engineCc: null,
      motorWatts: 1_500,
      topSpeedKmh: null,
      storageLiters: null,
      seatHeightMm: null,
      weightKg: null,
      rangeKm: 80,
      dayVnd: 120_000,
      weekVnd: 700_000,
      monthVnd: 2_000_000,
      hourVnd: 25_000,
      depositVnd: 1_500_000,
      islandLandmark: null,
    });
  });

  it('works the price table out while the prices are typed', async () => {
    mswServer.use(
      http.get(apiUrl('/fleet'), () =>
        HttpResponse.json({ bikeModels: [bikeModelFixture()], vehicles: [] }),
      ),
    );
    renderAt('/fleet/models/model-1');
    expect(await screen.findByText('1.286.000 đ')).toBeInTheDocument();
    const user = userEvent.setup();
    const week = screen.getByLabelText(label('weekVnd'));
    await user.clear(week);
    await user.type(week, '700000');
    expect(screen.getByText('1.000.000 đ')).toBeInTheDocument();
  });

  it('shows why a model with vehicles in use cannot be retired', async () => {
    mswServer.use(
      http.get(apiUrl('/fleet'), () =>
        HttpResponse.json({ bikeModels: [bikeModelFixture()], vehicles: [] }),
      ),
      http.patch(apiUrl('/bike-models/model-1'), () =>
        problem(409, 'IN_USE', { errors: [{ field: 'isActive', message: 'IN_USE' }] }),
      ),
    );
    renderAt('/fleet/models/model-1');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('switch', { name: translateVi('common.active') }));
    await user.click(screen.getByRole('button', { name: translateVi('common.save') }));
    expect(await screen.findByText(translateVi('errors.IN_USE'))).toBeInTheDocument();
  });

  it('offers the six landmarks in Vietnamese, and saves "Chưa chọn" as none', async () => {
    const sent: unknown[] = [];
    mswServer.use(
      http.get(apiUrl('/fleet'), () =>
        HttpResponse.json({
          bikeModels: [bikeModelFixture({ islandLandmark: 'DRAGON_BRIDGE' })],
          vehicles: [],
        }),
      ),
      http.get(apiUrl('/photos'), () => HttpResponse.json({ data: [] })),
      http.patch(apiUrl('/bike-models/model-1'), async ({ request }) => {
        const body = (await request.json()) as object;
        sent.push(body);
        return HttpResponse.json(bikeModelFixture(body));
      }),
    );
    renderAt('/fleet/models/model-1');
    const user = userEvent.setup();
    const select = await screen.findByLabelText(label('islandLandmark'));
    expect(
      within(select)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual([
      'Chưa chọn',
      'Cầu Rồng',
      'Biển Mỹ Khê',
      'Đèo Hải Vân',
      'Bán đảo Sơn Trà',
      'Ngũ Hành Sơn',
      'Phố cổ Hội An',
    ]);
    expect(select).toHaveValue('DRAGON_BRIDGE');
    await user.selectOptions(select, 'Chưa chọn');
    await user.click(screen.getByRole('button', { name: translateVi('common.save') }));
    expect(await screen.findByTestId('location')).toHaveTextContent('/fleet');
    expect(sent).toMatchObject([{ islandLandmark: null }]);
  });
});
