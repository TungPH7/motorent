import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';
import type { ContractBook } from '@motorent/contracts/alerts';
import { apiUrl, ownerUser, problem, signedInAs } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { ContractBooksPage } from './contract-books-page';

const label = (key: string, values?: Record<string, string | number>) =>
  translateVi(`books.${key}`, values);
const BOOK: ContractBook = {
  id: 'book-1',
  prefix: 'T',
  firstNumber: 1,
  lastNumber: 50,
  usedCount: 3,
  highestUsed: 5,
  missing: [3, 4],
  voided: [],
};

describe('ContractBooksPage', () => {
  it('adds a book and lists its missing numbers', async () => {
    let books: ContractBook[] = [];
    const sent: unknown[] = [];
    mswServer.use(
      signedInAs(ownerUser),
      http.get(apiUrl('/contract-books'), () => HttpResponse.json({ data: books })),
      http.post(apiUrl('/contract-books'), async ({ request }) => {
        sent.push(await request.json());
        books = [BOOK];
        return HttpResponse.json(BOOK, { status: 201 });
      }),
    );
    renderWithProviders(<ContractBooksPage />);
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(label('prefix')), 'T');
    await user.type(screen.getByLabelText(label('firstNumber')), '1');
    await user.type(screen.getByLabelText(label('lastNumber')), '50');
    await user.click(screen.getByRole('button', { name: label('add') }));
    await waitFor(() => expect(sent).toEqual([{ prefix: 'T', firstNumber: 1, lastNumber: 50 }]));
    expect(await screen.findByText(label('missing', { numbers: '3 và 4' }))).toBeInTheDocument();
  });

  it("voids a number with a reason, and shows the api's refusal at the field", async () => {
    const sent: unknown[] = [];
    mswServer.use(
      signedInAs(ownerUser),
      http.get(apiUrl('/contract-books'), () => HttpResponse.json({ data: [BOOK] })),
      http.post(apiUrl('/contract-books/:id/voids'), async ({ request }) => {
        sent.push(await request.json());
        return problem(409, 'PAPER_NUMBER_USED', {
          errors: [{ field: 'number', message: 'PAPER_NUMBER_USED' }],
        });
      }),
    );
    renderWithProviders(<ContractBooksPage />);
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(label('voidNumber')), '5');
    await user.type(screen.getByLabelText(label('voidReason')), 'Viết hỏng');
    await user.click(screen.getByRole('button', { name: label('void') }));
    await waitFor(() => expect(sent).toEqual([{ number: 5, reason: 'Viết hỏng' }]));
    expect(await screen.findByText(translateVi('errors.PAPER_NUMBER_USED'))).toBeInTheDocument();
  });

  it('explains contract books when there is none yet', async () => {
    mswServer.use(
      signedInAs(ownerUser),
      http.get(apiUrl('/contract-books'), () => HttpResponse.json({ data: [] })),
    );
    renderWithProviders(<ContractBooksPage />);
    expect(await screen.findByText(label('empty'))).toBeInTheDocument();
    expect(screen.getByRole('button', { name: label('add') })).toBeInTheDocument();
  });
});
