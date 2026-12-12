import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';
import type { AuditLogEntry } from '@motorent/contracts/audit';
import { apiUrl, ownerUser, signedInAs } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { AuditPage } from './audit-page';

const label = (key: string) => translateVi(`audit.${key}`);
const ENTRY: AuditLogEntry = {
  id: 'log-2',
  action: 'CONTRACT_UPDATED',
  entityType: 'Contract',
  entityId: 'c1',
  label: 'A-0123',
  actor: { id: 'u-staff', displayName: 'Lan' },
  before: { note: 'A', paperRentVnd: 450_000 },
  after: { note: 'B', paperRentVnd: 450_000 },
  createdAt: '2026-12-13T03:00:00.000Z',
};
const OLDER: AuditLogEntry = {
  ...ENTRY,
  id: 'log-1',
  action: 'CONTRACT_CREATED',
  before: null,
  after: { note: 'A' },
  createdAt: '2026-12-12T03:00:00.000Z',
};

function serve() {
  const asked: URL[] = [];
  mswServer.use(
    signedInAs(ownerUser),
    http.get(apiUrl('/audit-logs'), ({ request }) => {
      const url = new URL(request.url);
      asked.push(url);
      return url.searchParams.get('before') === 'cursor-1'
        ? HttpResponse.json({ data: [OLDER], nextCursor: null })
        : HttpResponse.json({ data: [ENTRY], nextCursor: 'cursor-1' });
    }),
    http.get(apiUrl('/users'), () => HttpResponse.json({ data: [] })),
  );
  return asked;
}

describe('AuditPage', () => {
  it('lists changes newest first with who, what and a link', async () => {
    serve();
    renderWithProviders(<AuditPage />, { route: '/audit' });
    // The filter offers every action too: read the entry itself.
    const item = await screen.findByRole('listitem');
    expect(
      within(item).getByText(translateVi('audit.actions.CONTRACT_UPDATED')),
    ).toBeInTheDocument();
    expect(within(item).getByText(/Lan/)).toBeInTheDocument();
    expect(within(item).getByRole('link', { name: /A-0123/ })).toHaveAttribute(
      'href',
      '/contracts/c1',
    );
  });

  it('shows the fields a correction changed', async () => {
    serve();
    renderWithProviders(<AuditPage />, { route: '/audit' });
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: label('showChanges') }));
    expect(screen.getByText(`${translateVi('audit.fields.note')}: A → B`)).toBeInTheDocument();
    expect(screen.queryByText(new RegExp(translateVi('audit.fields.paperRentVnd')))).toBeNull();
  });

  it('reads a change in plain words: no bookkeeping, shop times, yes and no', async () => {
    mswServer.use(
      signedInAs(ownerUser),
      http.get(apiUrl('/audit-logs'), () =>
        HttpResponse.json({
          data: [
            {
              ...ENTRY,
              action: 'CUSTOMER_UPDATED',
              entityType: 'Customer',
              before: {
                updatedAt: '2026-12-12T03:00:00.000Z',
                documentNumber: 'A',
                phoneHasWhatsApp: false,
                returnAt: '2026-12-12T03:00:00.000Z',
              },
              after: {
                updatedAt: '2026-12-13T03:00:00.000Z',
                documentNumber: 'B',
                phoneHasWhatsApp: true,
                returnAt: '2026-12-13T03:00:00.000Z',
              },
            },
          ],
          nextCursor: null,
        }),
      ),
      http.get(apiUrl('/users'), () => HttpResponse.json({ data: [] })),
    );
    renderWithProviders(<AuditPage />, { route: '/audit' });
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: label('showChanges') }));
    const field = (key: string) => translateVi(`audit.fields.${key}`);
    expect(screen.getByText(`${field('documentNumber')}: A → B`)).toBeInTheDocument();
    expect(
      screen.getByText(`${field('phoneHasWhatsApp')}: ${label('no')} → ${label('yes')}`),
    ).toBeInTheDocument();
    expect(
      screen.getByText(`${field('returnAt')}: 10:00 12/12/26 → 10:00 13/12/26`),
    ).toBeInTheDocument();
    expect(screen.queryByText(/updatedAt/)).toBeNull();
  });

  it('loads older entries', async () => {
    const asked = serve();
    renderWithProviders(<AuditPage />, { route: '/audit' });
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: label('more') }));
    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(2));
    const older = screen.getAllByRole('listitem')[1];
    if (older === undefined) throw new Error('no older entry');
    expect(
      within(older).getByText(translateVi('audit.actions.CONTRACT_CREATED')),
    ).toBeInTheDocument();
    expect(asked.some((url) => url.searchParams.get('before') === 'cursor-1')).toBe(true);
  });

  it('reads the record to show from the address bar', async () => {
    const asked = serve();
    renderWithProviders(<AuditPage />, { route: '/audit?entityType=Contract&entityId=c1' });
    await waitFor(() => expect(asked.length).toBeGreaterThan(0));
    expect(asked[0]?.searchParams.get('entityType')).toBe('Contract');
    expect(asked[0]?.searchParams.get('entityId')).toBe('c1');
  });
});
