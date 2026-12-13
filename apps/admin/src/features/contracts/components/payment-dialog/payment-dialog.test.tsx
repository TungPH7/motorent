import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { apiUrl, contractFixture, problem, signedInAs, staffUser } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { PaymentDialog } from './payment-dialog';

const label = (key: string) => translateVi(`contracts.page.${key}`);

/** The dialog open on a contract that is read again (rent owing changes) while it stays open. */
function Harness() {
  const [owing, setOwing] = useState(450_000);
  return (
    <>
      <button type="button" onClick={() => setOwing(0)}>
        reload
      </button>
      <PaymentDialog
        contract={{ ...contractFixture(), rentOwingVnd: owing }}
        open
        onClose={() => undefined}
      />
    </>
  );
}

describe('PaymentDialog', () => {
  it('keeps its requestId and amount when the contract is read again while it is open', async () => {
    const bodies: { requestId?: string; amountVnd?: number }[] = [];
    mswServer.use(
      signedInAs(staffUser),
      http.post(apiUrl('/contracts/:id/payments'), async ({ request }) => {
        bodies.push((await request.json()) as { requestId?: string; amountVnd?: number });
        return bodies.length === 1
          ? problem(503, 'UNKNOWN')
          : HttpResponse.json(contractFixture(), { status: 201 });
      }),
    );
    renderWithProviders(<Harness />);
    const user = userEvent.setup();
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: label('savePayment') }));
    await waitFor(() => expect(bodies).toHaveLength(1));
    // The answer was lost; on reconnect the contract is read again and the rent owing drops.
    await user.click(screen.getByRole('button', { name: 'reload', hidden: true }));
    await user.click(within(dialog).getByRole('button', { name: label('savePayment') }));
    await waitFor(() => expect(bodies).toHaveLength(2));
    expect(bodies[1]?.requestId).toBe(bodies[0]?.requestId);
    expect(bodies[1]?.amountVnd).toBe(450_000);
  });
});
