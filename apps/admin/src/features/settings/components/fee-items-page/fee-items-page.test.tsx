import type { FeeItem } from '@motorent/contracts/fee-items';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';
import { apiUrl, feeItemFixture } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { FeeItemsPage } from './fee-items-page';

describe('FeeItemsPage', () => {
  it('adds a fee and lists it', async () => {
    const items: FeeItem[] = [feeItemFixture()];
    const sent: unknown[] = [];
    mswServer.use(
      http.get(apiUrl('/fee-items'), () => HttpResponse.json({ data: items })),
      http.post(apiUrl('/fee-items'), async ({ request }) => {
        const body = (await request.json()) as { name: string; amountVnd: number };
        sent.push(body);
        const created = feeItemFixture({ ...body, id: 'fee-2' });
        items.push(created);
        return HttpResponse.json(created, { status: 201 });
      }),
    );
    renderWithProviders(<FeeItemsPage />, { route: '/settings/fees' });
    expect(await screen.findByText('Mất chìa khóa')).toBeInTheDocument();
    const user = userEvent.setup();
    await user.type(screen.getByLabelText(translateVi('fees.name')), 'Mất mũ bảo hiểm');
    await user.type(screen.getByLabelText(translateVi('fees.amount')), '150000');
    await user.click(screen.getByRole('button', { name: translateVi('fees.add') }));
    expect(await screen.findByText('Mất mũ bảo hiểm')).toBeInTheDocument();
    expect(screen.getByText('150.000 đ')).toBeInTheDocument();
    expect(sent).toEqual([{ name: 'Mất mũ bảo hiểm', amountVnd: 150_000 }]);
    expect(screen.getByLabelText(translateVi('fees.name'))).toHaveValue('');
  });

  it('asks for an amount before adding', async () => {
    let calls = 0;
    mswServer.use(
      http.get(apiUrl('/fee-items'), () => HttpResponse.json({ data: [] })),
      http.post(apiUrl('/fee-items'), () => {
        calls += 1;
        return HttpResponse.json({}, { status: 201 });
      }),
    );
    renderWithProviders(<FeeItemsPage />, { route: '/settings/fees' });
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(translateVi('fees.name')), 'Mất mũ');
    await user.click(screen.getByRole('button', { name: translateVi('fees.add') }));
    expect(await screen.findByText(translateVi('validation.required'))).toBeInTheDocument();
    expect(calls).toBe(0);
  });

  it('changes the amount of a fee', async () => {
    const sent: unknown[] = [];
    mswServer.use(
      http.get(apiUrl('/fee-items'), () => HttpResponse.json({ data: [feeItemFixture()] })),
      http.patch(apiUrl('/fee-items/fee-1'), async ({ request }) => {
        const body = (await request.json()) as Partial<FeeItem>;
        sent.push(body);
        return HttpResponse.json(feeItemFixture(body));
      }),
    );
    renderWithProviders(<FeeItemsPage />, { route: '/settings/fees' });
    const user = userEvent.setup();
    await user.click(
      await screen.findByRole('button', {
        name: translateVi('common.editOf', { name: 'Mất chìa khóa' }),
      }),
    );
    const amount = screen.getAllByLabelText(translateVi('fees.amount'))[1];
    if (!amount) throw new Error('no amount field in the row');
    await user.clear(amount);
    await user.type(amount, '250000');
    await user.click(screen.getByRole('button', { name: translateVi('common.save') }));
    expect(await screen.findByText('250.000 đ')).toBeInTheDocument();
    expect(sent).toEqual([{ name: 'Mất chìa khóa', amountVnd: 250_000, isActive: true }]);
  });
});
