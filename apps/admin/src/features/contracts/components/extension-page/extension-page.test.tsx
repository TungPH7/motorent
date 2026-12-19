import type { ScheduleConflict } from '@motorent/contracts/holds';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { LocationProbe } from '~/testing/location-probe';
import {
  apiUrl,
  bikeModelFixture,
  contractFixture,
  signedInAs,
  staffUser,
  vehicleFixture,
} from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { ExtensionPage } from './extension-page';

const label = (key: string, values?: Record<string, string | number>) =>
  translateVi(`contracts.extend.${key}`, values);
/** Two days after the fixture's return (24 Dec, 08:00 in Da Nang). */
const NEW_RETURN = '2026-12-26T08:00';

function serve({
  conflicts = [],
  answers = [() => HttpResponse.json(contractFixture(), { status: 201 })],
}: {
  conflicts?: ScheduleConflict[];
  answers?: (() => Response)[];
} = {}) {
  const sent: unknown[] = [];
  mswServer.use(
    signedInAs(staffUser),
    http.get(apiUrl('/contracts/:id'), () => HttpResponse.json(contractFixture())),
    http.get(apiUrl('/fleet'), () =>
      HttpResponse.json({ bikeModels: [bikeModelFixture()], vehicles: [vehicleFixture()] }),
    ),
    http.post(apiUrl('/holds/check'), () => HttpResponse.json({ conflicts })),
    http.post(apiUrl('/contracts/:id/extensions'), async ({ request }) => {
      sent.push(await request.json());
      const answer = answers[Math.min(sent.length, answers.length) - 1];
      return answer ? answer() : HttpResponse.json(contractFixture(), { status: 201 });
    }),
  );
  return sent;
}

function renderPage() {
  return renderWithProviders(
    <Routes>
      <Route path="/contracts/:id/extend" element={<ExtensionPage />} />
      <Route path="*" element={<LocationProbe />} />
    </Routes>,
    { route: '/contracts/contract-1/extend' },
  );
}

async function setNewReturn() {
  fireEvent.change(await screen.findByLabelText(label('newReturnAt')), {
    target: { value: NEW_RETURN },
  });
}

describe('ExtensionPage', () => {
  it('quotes the extra rent, asks a reason below it, and takes the rent due', async () => {
    const sent = serve();
    renderPage();
    const user = userEvent.setup();
    await setNewReturn();
    expect(await screen.findByText(label('listedExtra', { amount: 300_000 }))).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText(label('rentNow'))).toHaveValue('300.000'));
    const paper = screen.getByLabelText(label('paperExtra'));
    await user.clear(paper);
    await user.type(paper, '250000');
    await waitFor(() => expect(screen.getByLabelText(label('rentNow'))).toHaveValue('250.000'));
    await user.click(screen.getByRole('button', { name: label('submit') }));
    expect(await screen.findByText(translateVi('contracts.reasonRequired'))).toBeInTheDocument();
    expect(sent).toHaveLength(0);
    await user.type(screen.getByLabelText(label('reason')), 'Khách quen');
    await user.click(screen.getByRole('button', { name: label('submit') }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toMatchObject({
      newReturnAt: '2026-12-26T01:00:00.000Z',
      paperExtraVnd: 250_000,
      adjustmentReason: 'Khách quen',
      payment: { rentVnd: 250_000, method: 'CASH', foreignCash: null },
      acknowledgeConflicts: false,
    });
    expect(await screen.findByTestId('location')).toHaveTextContent('/contracts/contract-1');
  });

  it('extends for a guest who is away and pays later, with nothing taken now', async () => {
    const sent = serve();
    renderPage();
    const user = userEvent.setup();
    await setNewReturn();
    const now = screen.getByLabelText(label('rentNow'));
    await waitFor(() => expect(now).toHaveValue('300.000'));
    expect(screen.getByText(label('rentNowHint'))).toBeInTheDocument();
    await user.clear(now);
    await user.type(now, '0');
    await user.click(screen.getByRole('button', { name: label('submit') }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toMatchObject({
      paperExtraVnd: 300_000,
      payment: { rentVnd: 0, method: 'CASH', foreignCash: null },
    });
  });

  it("warns of another guest's hold and extends anyway", async () => {
    const sent = serve({
      conflicts: [
        {
          kind: 'HOLD',
          holdId: 'hold-9',
          customerName: 'Ana Lima',
          pickupAt: '2026-12-25T02:00:00.000Z',
          returnAt: '2026-12-27T02:00:00.000Z',
        },
      ],
    });
    renderPage();
    const user = userEvent.setup();
    await setNewReturn();
    await user.click(screen.getByRole('button', { name: label('submit') }));
    expect(await screen.findByText(/Ana Lima/)).toBeInTheDocument();
    expect(sent).toHaveLength(0);
    await user.click(screen.getByRole('button', { name: label('saveAnyway') }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toMatchObject({ acknowledgeConflicts: true });
  });

  it('sends the same request id again after a lost answer', async () => {
    const sent = serve({
      answers: [
        () => HttpResponse.error(),
        () => HttpResponse.json(contractFixture(), { status: 200 }),
      ],
    });
    renderPage();
    const user = userEvent.setup();
    await setNewReturn();
    await user.click(screen.getByRole('button', { name: label('submit') }));
    await waitFor(() => expect(sent).toHaveLength(1));
    await user.click(screen.getByRole('button', { name: label('submit') }));
    await waitFor(() => expect(sent).toHaveLength(2));
    const [first, second] = sent as { requestId: string }[];
    expect(second?.requestId).toBe(first?.requestId);
  });
});
