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

  it('folds the filters on a phone and counts the ones on', async () => {
    serve();
    renderWithProviders(<AuditPage />, {
      route: '/audit?entityType=Contract&action=CONTRACT_UPDATED',
    });
    const summary = await screen.findByText(translateVi('audit.filtersToggle', { count: 2 }));
    expect(summary.closest('details')).not.toHaveAttribute('open');
  });

  it('translates enum values and lists object fields', async () => {
    mswServer.use(
      signedInAs(ownerUser),
      http.get(apiUrl('/audit-logs'), () =>
        HttpResponse.json({
          data: [
            {
              ...ENTRY,
              action: 'PAYMENT_RECORDED',
              before: null,
              after: {
                contractId: 'c1',
                foreignCash: null,
                status: 'ACTIVE',
                payment: { amountVnd: 50_000, method: 'CASH' },
                driverIds: ['Lan', 'Minh'],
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
    const active = translateVi('audit.values.ACTIVE');
    expect(active).not.toBe('ACTIVE');
    expect(screen.getByText(`${field('status')}: ${active}`)).toBeInTheDocument();
    expect(screen.getByText(`${field('amountVnd')}: 50.000`)).toBeInTheDocument();
    expect(
      screen.getByText(`${field('method')}: ${translateVi('audit.values.CASH')}`),
    ).toBeInTheDocument();
    expect(screen.getByText(`${field('driverIds')}: Lan và Minh`)).toBeInTheDocument();
    expect(screen.queryByText(/\{/)).toBeNull();
    // The row already names the contract; its id says nothing to the owner.
    expect(screen.queryByText(/contractId/)).toBeNull();
    expect(screen.getByText(`${field('foreignCash')}: —`)).toBeInTheDocument();
  });

  it('says a colour in words and a model year without a thousands mark', async () => {
    mswServer.use(
      signedInAs(ownerUser),
      http.get(apiUrl('/audit-logs'), () =>
        HttpResponse.json({
          data: [
            {
              ...ENTRY,
              action: 'VEHICLE_UPDATED',
              entityType: 'Vehicle',
              // A row written before colours became a list keeps its words.
              before: { color: 'Đỏ đô', modelYear: null },
              after: { color: 'GREY_BLUE', modelYear: 2024 },
            },
          ],
          nextCursor: null,
        }),
      ),
      http.get(apiUrl('/users'), () => HttpResponse.json({ data: [] })),
    );
    renderWithProviders(<AuditPage />, { route: '/audit' });
    await userEvent
      .setup()
      .click(await screen.findByRole('button', { name: label('showChanges') }));
    const field = (key: string) => translateVi(`audit.fields.${key}`);
    expect(screen.getByText(`${field('color')}: Đỏ đô → Xanh xám`)).toBeInTheDocument();
    expect(screen.getByText(`${field('modelYear')}: — → 2024`)).toBeInTheDocument();
  });

  it('says the topic of a guide in words', async () => {
    mswServer.use(
      signedInAs(ownerUser),
      http.get(apiUrl('/audit-logs'), () =>
        HttpResponse.json({
          data: [
            {
              ...ENTRY,
              action: 'ARTICLE_GUIDE_SET',
              entityType: 'Article',
              entityId: 'a1',
              before: { topic: null, authorName: '' },
              after: { topic: 'ROAD_TRIPS', authorName: 'Test Writer' },
            },
          ],
          nextCursor: null,
        }),
      ),
      http.get(apiUrl('/users'), () => HttpResponse.json({ data: [] })),
    );
    renderWithProviders(<AuditPage />, { route: '/audit' });
    await userEvent
      .setup()
      .click(await screen.findByRole('button', { name: label('showChanges') }));
    const field = (key: string) => translateVi(`audit.fields.${key}`);
    expect(screen.getByText(`${field('topic')}: — → Cung đường`)).toBeInTheDocument();
  });

  it('names a row with no label by its kind only', async () => {
    mswServer.use(
      signedInAs(ownerUser),
      http.get(apiUrl('/audit-logs'), () =>
        HttpResponse.json({
          data: [{ ...ENTRY, entityType: 'ContractBook', entityId: 'book-1', label: null }],
          nextCursor: null,
        }),
      ),
      http.get(apiUrl('/users'), () => HttpResponse.json({ data: [] })),
    );
    renderWithProviders(<AuditPage />, { route: '/audit' });
    const [row] = await screen.findAllByRole('listitem');
    if (row === undefined) throw new Error('no row');
    expect(within(row).getByText(translateVi('audit.entities.ContractBook'))).toBeInTheDocument();
    expect(within(row).queryByText(/book-1/)).toBeNull();
  });
});
