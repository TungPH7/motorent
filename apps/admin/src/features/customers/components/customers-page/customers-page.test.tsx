import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';
import { apiUrl, customerFixture, signedInAs, staffUser } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { CustomersPage } from './customers-page';

function serve() {
  const searches: string[] = [];
  mswServer.use(
    signedInAs(staffUser),
    http.get(apiUrl('/customers'), ({ request }) => {
      const q = new URL(request.url).searchParams.get('q') ?? '';
      searches.push(q);
      const all = [
        customerFixture(),
        customerFixture({
          id: 'customer-2',
          fullName: 'Tom Baker',
          phone: '+61 412 345 678',
          phoneHasWhatsApp: false,
          nationality: null,
          documentType: null,
          documentNumber: null,
        }),
      ];
      return HttpResponse.json({
        data: all.filter((c) => c.fullName.toLowerCase().includes(q.toLowerCase())),
      });
    }),
  );
  return searches;
}

describe('CustomersPage', () => {
  it('lists the latest guests with their phone, country and document', async () => {
    serve();
    renderWithProviders(<CustomersPage />);
    const jane = await screen.findByRole('link', { name: /Jane Smith/ });
    expect(jane).toHaveAttribute('href', '/customers/customer-1');
    expect(jane).toHaveTextContent('+84 905 123 456');
    expect(jane).toHaveTextContent('Vương quốc Anh');
    expect(jane).toHaveTextContent('B1234567');
    expect(jane).toHaveTextContent('WhatsApp');
    expect(screen.getByRole('link', { name: /Tom Baker/ })).not.toHaveTextContent('WhatsApp');
    expect(screen.getByRole('link', { name: 'Thêm khách' })).toHaveAttribute(
      'href',
      '/customers/new',
    );
  });

  it('searches once the typing stops, not on every key', async () => {
    const searches = serve();
    renderWithProviders(<CustomersPage />);
    await screen.findByRole('link', { name: /Jane Smith/ });
    await userEvent.type(screen.getByRole('searchbox', { name: 'Tìm khách' }), 'smi');
    await waitFor(() => expect(screen.queryByRole('link', { name: /Tom Baker/ })).toBeNull());
    expect(screen.getByRole('link', { name: /Jane Smith/ })).toBeInTheDocument();
    expect(searches).toEqual(['', 'smi']);
  });

  it('says when nothing matches', async () => {
    serve();
    renderWithProviders(<CustomersPage />);
    await userEvent.type(await screen.findByRole('searchbox', { name: 'Tìm khách' }), 'zzz');
    expect(await screen.findByText('Không tìm thấy khách nào.')).toBeInTheDocument();
  });
});
