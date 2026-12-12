import type { CustomerDetail } from '@motorent/contracts/customers';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { LocationProbe } from '~/testing/location-probe';
import {
  apiUrl,
  customerFixture,
  driverFixture,
  problem,
  signedInAs,
  staffUser,
} from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { CustomerFormPage } from './customer-form-page';

const label = (key: string) => translateVi(`customers.${key}`);
const driverLabel = (key: string) => translateVi(`drivers.${key}`);

function serve(detail: CustomerDetail = { ...customerFixture(), drivers: [], rentalCount: 0 }) {
  const sent: { method: string; path: string; body: unknown }[] = [];
  let current = detail;
  const created = new Map<string, CustomerDetail>();
  mswServer.use(
    signedInAs(staffUser),
    http.get(apiUrl('/customers/:id'), ({ params }) =>
      HttpResponse.json(created.get(String(params.id)) ?? current),
    ),
    http.post(apiUrl('/customers'), async ({ request }) => {
      const body = (await request.json()) as object;
      sent.push({ method: 'POST', path: '/customers', body });
      const customer = customerFixture({ ...body, id: 'customer-9' });
      created.set(customer.id, { ...customer, drivers: [], rentalCount: 0 });
      return HttpResponse.json(customer, { status: 201 });
    }),
    http.put(apiUrl('/customers/:id'), async ({ request }) => {
      const body = await request.json();
      sent.push({ method: 'PUT', path: '/customers', body });
      return problem(409, 'CONFLICT_DOCUMENT_TAKEN', {
        errors: [{ field: 'documentNumber', message: 'CONFLICT_DOCUMENT_TAKEN' }],
      });
    }),
    http.post(apiUrl('/customers/:id/drivers'), async ({ request }) => {
      const body = (await request.json()) as object;
      sent.push({ method: 'POST', path: '/drivers', body });
      const driver = driverFixture({ ...body, id: 'driver-9' });
      current = { ...current, drivers: [...current.drivers, driver] };
      return HttpResponse.json(driver, { status: 201 });
    }),
  );
  return sent;
}

function renderAt(route: string) {
  return renderWithProviders(
    <Routes>
      <Route path="/customers/new" element={<CustomerFormPage />} />
      <Route path="/customers/:id" element={<CustomerFormPage />} />
      <Route path="*" element={<LocationProbe />} />
    </Routes>,
    { route },
  );
}

describe('CustomerFormPage', () => {
  it('adds a guest known only by name and phone, then opens them for drivers', async () => {
    const sent = serve();
    renderAt('/customers/new');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(label('fullName')), 'Tom Baker');
    await user.type(screen.getByLabelText(label('phone')), '+61 412 345 678');
    await user.click(screen.getByRole('button', { name: translateVi('common.save') }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]?.body).toEqual({
      fullName: 'Tom Baker',
      phone: '+61 412 345 678',
      phoneHasWhatsApp: false,
      nationality: null,
      documentType: null,
      documentNumber: null,
      hotel: '',
      emergencyContact: '',
    });
    expect(await screen.findByRole('heading', { name: 'Tom Baker' })).toBeInTheDocument();
  });

  it("links to the guest's holds", async () => {
    serve();
    renderAt('/customers/customer-1');
    expect(await screen.findByRole('link', { name: label('holds') })).toHaveAttribute(
      'href',
      '/holds?customerId=customer-1',
    );
  });

  it('says how often the guest rented, with a link to their contracts', async () => {
    serve({ ...customerFixture(), drivers: [], rentalCount: 2 });
    renderAt('/customers/customer-1');
    expect(
      await screen.findByText(translateVi('customers.rentalCount', { count: 2 })),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: translateVi('customers.contracts') })).toHaveAttribute(
      'href',
      '/contracts?customerId=customer-1',
    );
  });

  it('shows a passport already on file under the document number', async () => {
    serve();
    renderAt('/customers/customer-1');
    const user = userEvent.setup();
    expect(await screen.findByLabelText(label('fullName'))).toHaveValue('Jane Smith');
    expect(screen.getByLabelText(label('nationality'))).toHaveDisplayValue('Vương quốc Anh');
    await user.click(screen.getByRole('button', { name: translateVi('common.save') }));
    expect(
      await screen.findByText(translateVi('errors.CONFLICT_DOCUMENT_TAKEN')),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(label('documentNumber'))).toHaveAttribute('aria-invalid', 'true');
  });

  it('adds the guest as a driver with one tap, licence and all', async () => {
    const sent = serve();
    renderAt('/customers/customer-1');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: driverLabel('selfDrive') }));
    const form = screen.getByRole('group', { name: driverLabel('formTitle') });
    expect(within(form).getByLabelText(driverLabel('fullName'))).toHaveValue('Jane Smith');
    await user.selectOptions(within(form).getByLabelText(driverLabel('licenseClass')), 'A1');
    await user.type(within(form).getByLabelText(driverLabel('licenseNumber')), '790123456789');
    await user.type(within(form).getByLabelText(driverLabel('licenseIssuedOn')), '2019-04-02');
    await user.click(within(form).getByRole('button', { name: driverLabel('save') }));
    await waitFor(() => expect(sent.filter((call) => call.path === '/drivers')).toHaveLength(1));
    expect(sent.find((call) => call.path === '/drivers')?.body).toEqual({
      fullName: 'Jane Smith',
      licenseClass: 'A1',
      licenseNumber: '790123456789',
      licenseIssuedOn: '2019-04-02',
    });
    expect(await screen.findByText('790123456789')).toBeInTheDocument();
  });

  it('asks nothing more of a driver without a licence', async () => {
    const sent = serve();
    renderAt('/customers/customer-1');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: driverLabel('add') }));
    const form = screen.getByRole('group', { name: driverLabel('formTitle') });
    await user.type(within(form).getByLabelText(driverLabel('fullName')), 'Tom Smith');
    await user.selectOptions(within(form).getByLabelText(driverLabel('licenseClass')), 'A1');
    await user.type(within(form).getByLabelText(driverLabel('licenseNumber')), '123');
    await user.selectOptions(within(form).getByLabelText(driverLabel('licenseClass')), 'NONE');
    expect(within(form).queryByLabelText(driverLabel('licenseNumber'))).toBeNull();
    expect(within(form).queryByLabelText(driverLabel('licenseIssuedOn'))).toBeNull();
    await user.click(within(form).getByRole('button', { name: driverLabel('save') }));
    await waitFor(() => expect(sent.filter((call) => call.path === '/drivers')).toHaveLength(1));
    expect(sent.find((call) => call.path === '/drivers')?.body).toEqual({
      fullName: 'Tom Smith',
      licenseClass: 'NONE',
      licenseNumber: null,
      licenseIssuedOn: null,
    });
  });
});
