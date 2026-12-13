import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';
import type { FineLookupResponse } from '@motorent/contracts/lookup';
import { apiUrl, contractFixture, signedInAs, staffUser } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { FineLookupPage } from './fine-lookup-page';

const label = (key: string) => translateVi(`lookup.${key}`);
const BIKE = { id: 'vehicle-1', plate: '43B1-234.56' };

function serve(answer: FineLookupResponse) {
  const asked: URL[] = [];
  mswServer.use(
    signedInAs(staffUser),
    http.get(apiUrl('/lookup/fine'), ({ request }) => {
      asked.push(new URL(request.url));
      return HttpResponse.json(answer);
    }),
  );
  return asked;
}

async function lookUp(plate: string) {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText(label('plate')), plate);
  await user.type(screen.getByLabelText(label('at')), '2026-12-10T14:30');
  await user.click(screen.getByRole('button', { name: label('search') }));
}

describe('FineLookupPage', () => {
  it('finds the rental of a plate at a time', async () => {
    const contract = contractFixture();
    const asked = serve({
      vehicles: [{ ...BIKE, isActive: true }],
      matches: [{ contract, vehicle: BIKE }],
    });
    renderWithProviders(<FineLookupPage />);
    await lookUp('43b1 234.56');
    await waitFor(() => expect(asked).toHaveLength(1));
    expect(Object.fromEntries(asked[0]?.searchParams ?? [])).toEqual({
      plate: '43b1 234.56',
      at: '2026-12-10T07:30:00.000Z',
    });
    expect(await screen.findByText(contract.customer.fullName)).toBeInTheDocument();
    expect(
      screen.getByText(new RegExp(contract.customer.documentNumber ?? 'none')),
    ).toBeInTheDocument();
    expect(screen.getByText(new RegExp(contract.createdBy.displayName))).toBeInTheDocument();
    expect(screen.getByRole('link', { name: new RegExp(contract.paperNumber) })).toHaveAttribute(
      'href',
      `/contracts/${contract.id}`,
    );
  });

  it('says when the bike was not out, and when no bike has the plate', async () => {
    serve({ vehicles: [{ ...BIKE, isActive: true }], matches: [] });
    const view = renderWithProviders(<FineLookupPage />);
    await lookUp('43B1-234.56');
    expect(await screen.findByText(label('notOut'))).toBeInTheDocument();
    view.unmount();
    serve({ vehicles: [], matches: [] });
    renderWithProviders(<FineLookupPage />);
    await lookUp('99Z9-999.99');
    expect(await screen.findByText(label('noBike'))).toBeInTheDocument();
  });

  it("shows the guest's country and document type", async () => {
    const base = contractFixture();
    const contract = {
      ...base,
      customer: { ...base.customer, nationality: 'KR' as const, documentType: 'PASSPORT' as const },
    };
    serve({ vehicles: [{ ...BIKE, isActive: true }], matches: [{ contract, vehicle: BIKE }] });
    renderWithProviders(<FineLookupPage />);
    await lookUp('43B1-234.56');
    expect(await screen.findByText(/Hàn Quốc/)).toBeInTheDocument();
    expect(
      screen.getByText(new RegExp(translateVi('customers.documentTypes.PASSPORT'))),
    ).toBeInTheDocument();
  });
});
