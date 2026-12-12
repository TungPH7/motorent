import type { Contract } from '@motorent/contracts/contracts';
import { REQUIRED_CONTRACT_PHOTO_KINDS, type Photo } from '@motorent/contracts/photos';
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
  usePhotoQueueRunner();
  return null;
}

interface Sent {
  path: string;
  method: string;
  body: unknown;
}

function serve(riders = [driverFixture()]) {
  const sent: Sent[] = [];
  let contract: Contract = contractFixture();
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
    expect(rows).toHaveLength(REQUIRED_CONTRACT_PHOTO_KINDS.length);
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
      category: 'RENT',
      amountVnd: 100_000,
      method: 'CASH',
      foreignCash: null,
      note: '',
    });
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
});
