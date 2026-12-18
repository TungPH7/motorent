import type { Contract } from '@motorent/contracts/contracts';
import { REQUIRED_PHOTO_KINDS, type Photo } from '@motorent/contracts/photos';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { usePhotoQueueRunner } from '~/lib/photos/use-photo-queue-runner';
import {
  apiUrl,
  contractFixture,
  customerFixture,
  driverFixture,
  photoFixture,
  ownerUser,
  problem,
  signedInAs,
  staffUser,
} from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { ContractPage } from './contract-page';

vi.mock('~/lib/photos/compress-photo', () => ({
  compressPhoto: (file: Blob) => Promise.resolve(new Blob([file], { type: 'image/jpeg' })),
}));

const label = (key: string, values?: Record<string, string | number>) =>
  translateVi(`contracts.page.${key}`, values);
const kindLabel = (kind: string) => translateVi(`photos.kinds.${kind}`);

/** AppShell runs the photo queue in the app; the page alone needs it here. */
function PhotoQueue() {
  usePhotoQueueRunner(staffUser.id);
  return null;
}

interface Sent {
  path: string;
  method: string;
  body: unknown;
}

function serve(riders = [driverFixture()], start: Contract = contractFixture()) {
  const sent: Sent[] = [];
  let contract: Contract = start;
  const photos: Photo[] = [];
  mswServer.use(
    signedInAs(staffUser),
    http.get(apiUrl('/contracts/:id'), () => HttpResponse.json(contract)),
    http.get(apiUrl('/customers/:id'), () =>
      HttpResponse.json({ ...customerFixture(), drivers: riders, rentalCount: 1 }),
    ),
    http.get(apiUrl('/photos'), ({ request }) => {
      const ownerId = new URL(request.url).searchParams.get('ownerId');
      return HttpResponse.json({ data: photos.filter((photo) => photo.ownerId === ownerId) });
    }),
    http.post(apiUrl('/photos'), async ({ request }) => {
      // undici cannot parse a multipart body jsdom wrote; read the text fields from the raw body.
      const raw = await request.text();
      const field = (name: string) =>
        new RegExp(`name="${name}"\\r\\n\\r\\n([^\\r]*)`).exec(raw)?.[1];
      const kind = field('kind');
      const ownerId = field('ownerId');
      sent.push({ path: '/photos', method: 'POST', body: { kind, ownerId } });
      const photo = photoFixture({ id: `photo-${photos.length + 1}`, kind: 'ODOMETER' });
      photos.push(photo);
      contract = {
        ...contract,
        missingPhotoKinds: contract.missingPhotoKinds.filter((missing) => missing !== kind),
      };
      return HttpResponse.json(photo, { status: 201 });
    }),
    http.post(apiUrl('/contracts/:id/payments'), async ({ request }) => {
      sent.push({ path: '/payments', method: 'POST', body: await request.json() });
      return HttpResponse.json(contract, { status: 201 });
    }),
    http.patch(apiUrl('/contracts/:id'), async ({ request }) => {
      sent.push({ path: '/contracts', method: 'PATCH', body: await request.json() });
      return HttpResponse.json(contract);
    }),
  );
  return sent;
}

const sentTo = (sent: Sent[], path: string) => sent.filter((item) => item.path === path);

function renderPage() {
  return renderWithProviders(
    <Routes>
      <Route
        path="/contracts/:id"
        element={
          <>
            <PhotoQueue />
            <ContractPage />
          </>
        }
      />
    </Routes>,
    { route: '/contracts/contract-1' },
  );
}

describe('ContractPage', () => {
  it("joins the riders' names as a list", async () => {
    const base = contractFixture();
    serve(undefined, {
      ...base,
      drivers: [
        { id: 'driver-1', fullName: 'Lan', licenseClass: 'A1' },
        { id: 'driver-2', fullName: 'Minh', licenseClass: 'A1' },
      ],
    });
    renderPage();
    expect(await screen.findByText('Lan và Minh')).toBeInTheDocument();
  });

  it('says Mức pin for an electric bike', async () => {
    const base = contractFixture();
    serve(undefined, { ...base, vehicle: { ...base.vehicle, type: 'ELECTRIC' } });
    renderPage();
    expect(await screen.findByText(translateVi('contracts.battery'))).toBeInTheDocument();
    expect(screen.queryByText(translateVi('contracts.fuel'))).toBeNull();
  });

  it('shows the money: listed and paper amounts, the discount with its reason, what was taken', async () => {
    serve();
    renderPage();
    const heading = await screen.findByRole('heading', { name: label('moneyCard') });
    const money = heading.closest('section');
    expect(money).not.toBeNull();
    if (!money) return;
    expect(
      within(money).getByText(
        translateVi('contracts.adjustment', { kind: 'DISCOUNT', amount: 50_000, line: 'RENT' }),
        { exact: false },
      ),
    ).toBeInTheDocument();
    expect(within(money).getByText(/Khách quen/)).toBeInTheDocument();
    expect(within(money).getAllByText('400.000 đ').length).toBeGreaterThan(0);
    expect(within(money).getByText('2.000.000 đ')).toBeInTheDocument();
  });

  it('lists the seven photos it needs, sends one taken, and reads the contract again', async () => {
    const sent = serve();
    renderPage();
    const checklist = await screen.findByRole('list', { name: label('photosCard') });
    const rows = within(checklist).getAllByRole('listitem');
    expect(rows).toHaveLength(REQUIRED_PHOTO_KINDS.CONTRACT.length);
    const odometer = rows.find((row) => row.textContent?.includes(kindLabel('ODOMETER')));
    expect(odometer).toBeDefined();
    if (!odometer) return;
    expect(within(odometer).getByText(label('photoMissing'))).toBeInTheDocument();
    fireEvent.change(within(odometer).getByLabelText(kindLabel('ODOMETER')), {
      target: { files: [new File([new Uint8Array([0xff, 0xd8, 0xff])], 'km.jpg')] },
    });
    await waitFor(() => expect(sentTo(sent, '/photos')).toHaveLength(1));
    expect(sentTo(sent, '/photos')[0]?.body).toEqual({ kind: 'ODOMETER', ownerId: 'contract-1' });
    await waitFor(() =>
      expect(within(odometer).queryByText(label('photoMissing'))).not.toBeInTheDocument(),
    );
    expect(within(odometer).getByText(label('photoCount', { count: 1 }))).toBeInTheDocument();
  });

  it('sends a waiting photo at once when staff tap "Gửi ngay"', async () => {
    const sent = serve();
    mswServer.use(
      http.post(apiUrl('/photos'), () => HttpResponse.json({ code: 'UNKNOWN' }, { status: 503 }), {
        once: true,
      }),
    );
    renderPage();
    const odometer = await screen.findByLabelText(kindLabel('ODOMETER'));
    fireEvent.change(odometer, {
      target: { files: [new File([new Uint8Array([0xff, 0xd8, 0xff])], 'km.jpg')] },
    });
    const sendNow = await screen.findByRole('button', { name: label('sendNow') });
    fireEvent.click(sendNow);
    // Well before the queue's own retry (5 s).
    await waitFor(() => expect(sentTo(sent, '/photos')).toHaveLength(1), { timeout: 2_000 });
  });

  it('takes the next payment', async () => {
    const sent = serve();
    renderPage();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: label('recordPayment') }));
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText(label('amount')), '100000');
    await user.click(within(dialog).getByRole('button', { name: label('savePayment') }));
    await waitFor(() => expect(sentTo(sent, '/payments')).toHaveLength(1));
    expect(sentTo(sent, '/payments')[0]?.body).toEqual({
      requestId: expect.stringMatching(/^[0-9a-f-]{36}$/) as unknown,
      category: 'RENT',
      amountVnd: 100_000,
      method: 'CASH',
      foreignCash: null,
      note: '',
    });
  });

  it('sends the same requestId when Lưu is pressed again after an error', async () => {
    serve();
    const bodies: { requestId?: string }[] = [];
    mswServer.use(
      http.post(apiUrl('/contracts/:id/payments'), async ({ request }) => {
        bodies.push((await request.json()) as { requestId?: string });
        return bodies.length === 1
          ? problem(503, 'UNKNOWN')
          : HttpResponse.json(contractFixture(), { status: 201 });
      }),
    );
    renderPage();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: label('recordPayment') }));
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText(label('amount')), '100000');
    await user.click(within(dialog).getByRole('button', { name: label('savePayment') }));
    await waitFor(() => expect(bodies).toHaveLength(1));
    await user.click(within(dialog).getByRole('button', { name: label('savePayment') }));
    await waitFor(() => expect(bodies).toHaveLength(2));
    expect(bodies[0]?.requestId).toMatch(/^[0-9a-f-]{36}$/);
    expect(bodies[1]?.requestId).toBe(bodies[0]?.requestId);
  });

  it('shows a foreign amount the request rules refuse at its own field in the payment dialog', async () => {
    const sent = serve();
    renderPage();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: label('recordPayment') }));
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText(label('amount')), '100000');
    await user.click(
      within(dialog).getByRole('switch', { name: translateVi('contracts.foreignOn') }),
    );
    await user.type(within(dialog).getByLabelText(translateVi('contracts.foreignCurrency')), 'IDR');
    const foreign = within(dialog).getByLabelText(translateVi('contracts.foreignAmount'));
    await user.type(foreign, '200000000');
    await user.click(within(dialog).getByRole('button', { name: label('savePayment') }));
    await waitFor(() => expect(foreign).toHaveAttribute('aria-invalid', 'true'));
    expect(sentTo(sent, '/payments')).toHaveLength(0);
  });

  it('corrects a typo, sending only what may change', async () => {
    const sent = serve();
    renderPage();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: label('correct') }));
    const odometer = screen.getByLabelText(translateVi('contracts.odometer'));
    await user.clear(odometer);
    await user.type(odometer, '1300');
    await user.click(screen.getByRole('button', { name: label('saveCorrection') }));
    await waitFor(() => expect(sentTo(sent, '/contracts')).toHaveLength(1));
    expect(sentTo(sent, '/contracts')[0]?.body).toEqual({
      updatedAt: contractFixture().updatedAt,
      paperRentVnd: 400_000,
      paperDeliveryFeeVnd: 0,
      adjustmentReason: 'Khách quen',
      deposit: { amountVnd: 2_000_000, method: 'CASH' },
      paperNumber: 'A-0123',
      driverIds: ['driver-1'],
      itemsGiven: { helmets: 2, raincoats: 1, registrationCopy: true },
      pickupOdometerKm: 1_300,
      fuelPercent: 50,
      note: '',
      unlicensedAcknowledged: false,
    });
  });

  it('asks for the signed undertaking when a correction adds a rider without the licence', async () => {
    const tom = driverFixture({ id: 'driver-2', fullName: 'Tom Smith', licenseClass: 'NONE' });
    const sent = serve([driverFixture(), tom]);
    renderPage();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: label('correct') }));
    await user.click(await screen.findByRole('checkbox', { name: /Tom Smith/ }));
    await user.click(screen.getByRole('button', { name: label('saveCorrection') }));
    expect(
      await screen.findByText(translateVi('contracts.unlicensedRequired')),
    ).toBeInTheDocument();
    expect(sentTo(sent, '/contracts')).toHaveLength(0);
    await user.click(
      screen.getByRole('checkbox', { name: translateVi('contracts.unlicensedAcknowledged') }),
    );
    await user.click(screen.getByRole('button', { name: label('saveCorrection') }));
    await waitFor(() => expect(sentTo(sent, '/contracts')).toHaveLength(1));
    expect(sentTo(sent, '/contracts')[0]?.body).toMatchObject({
      driverIds: ['driver-1', 'driver-2'],
      unlicensedAcknowledged: true,
    });
  });

  it('offers another bike for the same guest', async () => {
    serve();
    renderPage();
    expect(await screen.findByRole('link', { name: label('sameGuest') })).toHaveAttribute(
      'href',
      '/contracts/new?fromContract=contract-1',
    );
  });

  it('offers extend, swap and return on a rental under way, and none once returned', async () => {
    serve();
    const { unmount } = renderPage();
    expect(await screen.findByRole('link', { name: label('extend') })).toHaveAttribute(
      'href',
      '/contracts/contract-1/extend',
    );
    expect(screen.getByRole('link', { name: label('swap') })).toHaveAttribute(
      'href',
      '/contracts/contract-1/swap',
    );
    expect(screen.getByRole('link', { name: label('takeBack') })).toHaveAttribute(
      'href',
      '/contracts/contract-1/return',
    );
    unmount();
    serve([driverFixture()], contractFixture({ status: 'RETURNED' }));
    renderPage();
    expect(await screen.findByText(label('returned'))).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: label('extend') })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: label('takeBack') })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: label('correct') })).not.toBeInTheDocument();
  });

  it('shows the deposit method and what is held, and takes the rent owing', async () => {
    serve(
      [driverFixture()],
      contractFixture({
        deposit: { amountVnd: 2_000_000, method: 'TRANSFER', heldVnd: 2_000_000 },
        rentOwingVnd: 1_250_000,
      }),
    );
    renderPage();
    const heading = await screen.findByRole('heading', { name: label('moneyCard') });
    const money = heading.closest('section');
    if (!money) throw new Error('no money card');
    expect(within(money).getByText(translateVi('contracts.methods.TRANSFER'))).toBeInTheDocument();
    expect(within(money).getByText(label('held', { amount: 2_000_000 }))).toBeInTheDocument();
    expect(within(money).getByText(label('rentOwing', { amount: 1_250_000 }))).toBeInTheDocument();
    const user = userEvent.setup();
    await user.click(within(money).getByRole('button', { name: label('recordPayment') }));
    expect(within(screen.getByRole('dialog')).getByLabelText(label('amount'))).toHaveValue(
      '1.250.000',
    );
  });

  it('lists an extension and a swap with their photos', async () => {
    serve(
      [driverFixture()],
      contractFixture({
        extensions: [
          {
            id: 'extension-1',
            previousReturnAt: '2026-12-24T01:00:00.000Z',
            newReturnAt: '2026-12-26T01:00:00.000Z',
            listedExtraVnd: 300_000,
            paperExtraVnd: 300_000,
            note: '',
            createdBy: { id: 'u-staff', displayName: 'Lan' },
            createdAt: '2026-12-22T03:00:00.000Z',
          },
        ],
        swaps: [
          {
            id: 'swap-1',
            fromVehicle: { id: 'vehicle-1', plate: '43B1-234.56' },
            toVehicle: { id: 'vehicle-2', plate: '43B1-222.22' },
            // Swapped before the extension was written, but written after it.
            swappedAt: '2026-12-22T02:00:00.000Z',
            fromOdometerKm: 1_300,
            fromFuelPercent: 25,
            toOdometerKm: 5_000,
            toFuelPercent: 100,
            reason: 'Xe chết máy',
            createdBy: { id: 'u-staff', displayName: 'Lan' },
            createdAt: '2026-12-22T05:00:00.000Z',
            missingOldPhotoKinds: ['VEHICLE_FRONT'],
            missingNewPhotoKinds: [],
          },
        ],
      }),
    );
    renderPage();
    const heading = await screen.findByRole('heading', { name: label('addendaCard') });
    const addenda = heading.closest('section');
    if (!addenda) throw new Error('no addenda card');
    expect(
      within(addenda).getByText(label('extraOf', { listed: 300_000, paper: 300_000 })),
    ).toBeInTheDocument();
    expect(within(addenda).getByText(/43B1-222\.22/)).toBeInTheDocument();
    expect(within(addenda).getByText(/Xe chết máy/)).toBeInTheDocument();
    for (const owner of ['EXTENSION', 'SWAP_OLD', 'SWAP_NEW']) {
      const name = translateVi(`photos.owners.${owner}`);
      expect(within(addenda).getByRole('list', { name })).toBeInTheDocument();
      // Both sides of a swap look alike: each list says which bike it is for.
      expect(within(addenda).getByRole('heading', { name })).toBeInTheDocument();
    }
    // Addenda read in the order they were written.
    const extension = within(addenda).getByText(/^Gia hạn:/);
    const swap = within(addenda).getByText(/^Đổi xe:/);
    expect(extension.compareDocumentPosition(swap) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('shows the return record with its deposit refund', async () => {
    serve(
      [driverFixture()],
      contractFixture({
        status: 'RETURNED',
        return: {
          returnedAt: '2026-12-24T04:00:00.000Z',
          odometerKm: 1_400,
          fuelPercent: 50,
          itemsBack: { helmets: 1, raincoats: 1, registrationCopy: true },
          condition: 'Trầy nhẹ',
          pickup: null,
          listedLateFeeVnd: 90_000,
          paperLateFeeVnd: 90_000,
          listedPickupFeeVnd: 0,
          paperPickupFeeVnd: 0,
          depositRefundVnd: 1_810_000,
          depositRefundMethod: 'CASH',
          createdBy: { id: 'u-staff', displayName: 'Lan' },
          createdAt: '2026-12-24T04:00:00.000Z',
          missingPhotoKinds: [],
        },
      }),
    );
    renderPage();
    const heading = await screen.findByRole('heading', { name: label('returnCard') });
    const card = heading.closest('section');
    if (!card) throw new Error('no return card');
    expect(
      within(card).getByText(
        label('depositRefunded', {
          amount: 1_810_000,
          method: translateVi('contracts.return.refundMethods.CASH'),
        }),
      ),
    ).toBeInTheDocument();
    expect(within(card).getByText(/Trầy nhẹ/)).toBeInTheDocument();
    expect(
      within(card).getByRole('list', { name: translateVi('photos.owners.RETURN') }),
    ).toBeInTheDocument();
  });

  it('records a correction back with a reason as a negative amount', async () => {
    const sent = serve();
    renderPage();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: label('recordPayment') }));
    const dialog = screen.getByRole('dialog', { name: label('paymentTitle') });
    await user.selectOptions(within(dialog).getByLabelText(label('category')), 'RENT');
    expect(within(dialog).queryByText(label('giveBackHint'))).not.toBeInTheDocument();
    await user.click(within(dialog).getByRole('switch', { name: label('giveBack') }));
    // The staff type the amount as it is; the hint says it comes off what was collected.
    expect(within(dialog).getByText(label('giveBackHint'))).toBeInTheDocument();
    await user.type(within(dialog).getByLabelText(label('amount')), '50000');
    await user.click(within(dialog).getByRole('button', { name: label('savePayment') }));
    expect(
      await within(dialog).findByText(translateVi('validation.reasonRequired')),
    ).toBeInTheDocument();
    expect(sentTo(sent, '/payments')).toHaveLength(0);
    await user.type(within(dialog).getByLabelText(label('paymentNote')), 'Nhập thừa');
    await user.click(within(dialog).getByRole('button', { name: label('savePayment') }));
    await waitFor(() => expect(sentTo(sent, '/payments')).toHaveLength(1));
    expect(sentTo(sent, '/payments')[0]?.body).toEqual({
      requestId: expect.stringMatching(/^[0-9a-f-]{36}$/) as unknown,
      category: 'RENT',
      amountVnd: -50_000,
      method: 'CASH',
      foreignCash: null,
      note: 'Nhập thừa',
    });
  });

  it('corrects the paper rent with a reason', async () => {
    const sent = serve();
    renderPage();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: label('correct') }));
    const rent = screen.getByLabelText(translateVi('contracts.paperRent'));
    await user.clear(rent);
    await user.type(rent, '420000');
    const reason = screen.getByLabelText(label('correctionReason'));
    await user.clear(reason);
    await user.type(reason, 'Giảm thêm');
    await user.click(screen.getByRole('button', { name: label('saveCorrection') }));
    await waitFor(() => expect(sentTo(sent, '/contracts')).toHaveLength(1));
    expect(sentTo(sent, '/contracts')[0]?.body).toMatchObject({
      paperRentVnd: 420_000,
      adjustmentReason: 'Giảm thêm',
    });
  });

  it('links the owner to the history of the contract, and staff not', async () => {
    serve();
    mswServer.use(signedInAs(ownerUser));
    const view = renderPage();
    expect(
      await screen.findByRole('link', { name: translateVi('contracts.page.history') }),
    ).toHaveAttribute('href', '/audit?entityType=Contract&entityId=contract-1');
    view.unmount();
    serve();
    renderPage();
    await screen.findByRole('link', { name: translateVi('contracts.page.extend') });
    expect(screen.queryByRole('link', { name: translateVi('contracts.page.history') })).toBeNull();
  });
});
