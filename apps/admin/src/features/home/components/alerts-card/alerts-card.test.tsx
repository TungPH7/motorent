import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';
import type { Alert } from '@motorent/contracts/alerts';
import { apiUrl, ownerUser, signedInAs } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { AlertsCard } from './alerts-card';

const label = (key: string, values?: Record<string, string | number>) =>
  translateVi(`home.alerts.${key}`, values);
const person = { id: 'u-lan', displayName: 'Lan' };
const ALERTS: Alert[] = [
  { kind: 'BACKUP_STALE', id: 'BACKUP_STALE:backup', lastAt: null },
  {
    kind: 'CASH_TO_CONFIRM',
    id: 'CASH_TO_CONFIRM:c1',
    closingId: 'c1',
    user: person,
    countedVnd: 2_440_000,
    differenceVnd: -10_000,
    submittedAt: '2026-12-12T14:00:00.000Z',
  },
  {
    kind: 'CASH_NOT_CLOSED',
    id: 'CASH_NOT_CLOSED:u-lan',
    user: person,
    since: '2026-12-11T10:00:00.000Z',
  },
  {
    kind: 'PHOTOS_MISSING',
    id: 'PHOTOS_MISSING:RETURN:contract-1',
    occasion: 'RETURN',
    contract: { id: 'contract-1', paperNumber: 'A-0123' },
    since: '2026-12-12T03:00:00.000Z',
    missingKinds: ['VEHICLE_FRONT', 'ODOMETER'],
  },
  {
    kind: 'ODOMETER_MISMATCH',
    id: 'ODOMETER_MISMATCH:contract-2',
    occasion: 'HANDOVER',
    subjectId: 'contract-2',
    contract: { id: 'contract-2', paperNumber: 'A-0124' },
    plate: '43B1-111.11',
    recordedKm: 1_200,
    enteredKm: 1_250,
    at: '2026-12-12T03:00:00.000Z',
  },
  {
    kind: 'PAPER_NUMBER_MISSING',
    id: 'PAPER_NUMBER_MISSING:book-1',
    book: { id: 'book-1', prefix: 'T' },
    numbers: [3, 4],
    count: 2,
  },
];

describe('AlertsCard', () => {
  it('words each alert and links to where it is fixed', async () => {
    mswServer.use(
      signedInAs(ownerUser),
      http.get(apiUrl('/alerts'), () => HttpResponse.json({ data: ALERTS })),
    );
    renderWithProviders(<AlertsCard isOwner />);
    const card = await screen.findByRole('region', { name: label('title') });
    const items = within(card).getAllByRole('listitem');
    expect(items).toHaveLength(6);
    expect(within(card).getByText(label('BACKUP_NONE'))).toBeInTheDocument();
    expect(within(card).getByText(/Lan đã chốt 2\.440\.000 đ/)).toBeInTheDocument();
    expect(within(card).getByText(/Lệch -10\.000 đ|Lệch −10\.000 đ/)).toBeInTheDocument();
    expect(within(card).getByText(/A-0124 \(43B1-111\.11\)/)).toBeInTheDocument();
    expect(within(card).getByText(/còn thiếu số 3, 4/)).toBeInTheDocument();
    const hrefs = within(card)
      .getAllByRole('link')
      .map((link) => link.getAttribute('href'));
    expect(hrefs).toEqual([
      '/cash',
      '/cash',
      '/contracts/contract-1',
      '/contracts/contract-2',
      '/settings/books',
    ]);
  });

  it('marks a km mismatch seen with a note', async () => {
    let reads = 0;
    const sent: unknown[] = [];
    mswServer.use(
      signedInAs(ownerUser),
      http.get(apiUrl('/alerts'), () => {
        reads += 1;
        return HttpResponse.json({ data: ALERTS });
      }),
      http.post(apiUrl('/alerts/acknowledgements'), async ({ request }) => {
        sent.push(await request.json());
        return new HttpResponse(null, { status: 201 });
      }),
    );
    renderWithProviders(<AlertsCard isOwner />);
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: label('seen') }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: label('seenSave') }));
    expect(
      await within(dialog).findByText(translateVi('validation.tooShort', { minimum: 1 })),
    ).toBeInTheDocument();
    expect(sent).toHaveLength(0);
    await user.type(within(dialog).getByLabelText(label('seenNote')), 'Chủ tiệm chạy thử xe');
    await user.click(within(dialog).getByRole('button', { name: label('seenSave') }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toEqual({
      kind: 'ODOMETER_MISMATCH',
      subjectId: 'contract-2',
      note: 'Chủ tiệm chạy thử xe',
    });
    await waitFor(() => expect(reads).toBeGreaterThan(1));
  });

  it('shows an error with Thử lại when alerts cannot load', async () => {
    let calls = 0;
    mswServer.use(
      signedInAs(ownerUser),
      http.get(apiUrl('/alerts'), () => {
        calls += 1;
        return HttpResponse.json({ code: 'UNKNOWN' }, { status: 500 });
      }),
    );
    renderWithProviders(<AlertsCard isOwner />);
    expect(await screen.findByText(label('loadError'))).toBeInTheDocument();
    const before = calls;
    await userEvent.click(screen.getByRole('button', { name: translateVi('common.retry') }));
    await waitFor(() => expect(calls).toBeGreaterThan(before));
  });

  it('keeps the alerts it has when a refresh in the background fails', async () => {
    let calls = 0;
    mswServer.use(
      signedInAs(ownerUser),
      http.get(apiUrl('/alerts'), () => {
        calls += 1;
        return calls === 1
          ? HttpResponse.json({ data: ALERTS })
          : HttpResponse.json({ code: 'UNKNOWN' }, { status: 500 });
      }),
    );
    renderWithProviders(<AlertsCard isOwner />);
    const card = await screen.findByRole('region', { name: label('title') });
    expect(within(card).getAllByRole('listitem')).toHaveLength(6);
    // TanStack Query listens on window: the page coming back into view refetches the alerts.
    window.dispatchEvent(new Event('visibilitychange'));
    await waitFor(() => expect(calls).toBe(2));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.queryByText(label('loadError'))).toBeNull();
    expect(within(card).getAllByRole('listitem')).toHaveLength(6);
  });
});
