import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { locales } from '~/config/i18n';
import { bikeModelFixture } from '~/testing/msw/public-api';
import { MESSAGES, renderWithIntl } from '~/testing/render';
import { PriceBoard } from './price-board';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock(),
);

const model = (n: number, name = `Honda Bike ${n}`) =>
  bikeModelFixture({ slug: `bike-${n}`, name });
const lead = bikeModelFixture();
const evo = bikeModelFixture({ slug: 'evo', name: 'VinFast Evo', weekVnd: 0, hourVnd: 0 });

/** jsdom applies no stylesheet: both layouts are there, the wide one first. */
const tables = () => screen.getAllByRole('table');
const wide = () => tables()[0] as HTMLElement;
const narrow = () => tables().slice(1);
/** The dash and the prices as the tiles spell them. */
const tiles = (cell: HTMLElement) => cell.querySelector('[data-tiles]')?.textContent;

/** What a screen reader reads: the tiles are a picture. */
const spoken = (cell: HTMLElement) => {
  const copy = cell.cloneNode(true) as HTMLElement;
  copy.querySelectorAll('[aria-hidden]').forEach((picture) => picture.remove());
  return copy.textContent;
};

describe('PriceBoard', () => {
  it('is a section of its own with its heading', () => {
    renderWithIntl(<PriceBoard models={[lead]} />);
    const section = screen.getByRole('region', { name: 'Full price list' });
    expect(within(section).getByRole('heading', { level: 2 })).toBeInTheDocument();
    expect(section).toHaveTextContent('In Vietnamese dong, the same for every rider.');
  });

  // The boards are laid out as a guest nears them: the room they keep is counted from their rows.
  it('keeps the room of a row for each bike', () => {
    renderWithIntl(<PriceBoard models={[lead, evo, model(3)]} />);
    const section = screen.getByRole('region', { name: 'Full price list' });
    expect(section.style.getPropertyValue('--board-bikes')).toBe('3');
  });

  it('names every table, and lists the plans and the deposit of each bike', () => {
    renderWithIntl(<PriceBoard models={[lead, evo]} />);
    for (const table of tables()) {
      expect(table).toHaveAccessibleName('Rental prices by bike and plan, in Vietnamese dong');
    }
    expect(within(wide()).getAllByRole('columnheader').map(spoken)).toEqual([
      'Bike',
      'Hour',
      'Day',
      'Week',
      'Month',
      'Deposit',
    ]);
    const row = within(wide()).getByRole('row', { name: /Honda Lead/ });
    for (const price of ['30.000 ₫', '150.000 ₫', '900.000 ₫', '2.500.000 ₫', '2.000.000 ₫']) {
      expect(within(row).getByText(price)).toBeInTheDocument();
    }
    expect(within(row).getAllByRole('cell').map(tiles)).toEqual([
      '30.000',
      '150.000',
      '900.000',
      '2.500.000',
      '2.000.000',
    ]);
  });

  it('stands the bikes side by side on a phone, the plans down the side', () => {
    renderWithIntl(<PriceBoard models={[lead, evo]} />);
    const [table] = narrow();
    const inTable = within(table as HTMLElement);
    expect(inTable.getAllByRole('columnheader').map(spoken)).toEqual(['Honda Lead', 'VinFast Evo']);
    expect(inTable.getAllByRole('rowheader').map(spoken)).toEqual([
      'Hour',
      'Day',
      'Week',
      'Month',
      'Deposit',
    ]);
  });

  it('puts three bikes on a board on a phone, and every bike once', () => {
    renderWithIntl(<PriceBoard models={[1, 2, 3, 4, 5, 6, 7, 8].map((n) => model(n))} />);
    expect(narrow().map((table) => within(table).getAllByRole('columnheader').length)).toEqual([
      3, 3, 2,
    ]);
    expect(within(wide()).getAllByRole('rowheader')).toHaveLength(8);
  });

  it('tells the boards on a phone apart by the names of their bikes', () => {
    const { unmount } = renderWithIntl(
      <PriceBoard models={[1, 2, 3, 4].map((n) => model(n, `Honda N${n}`))} />,
    );
    expect(tables().map((table) => table.querySelector('caption')?.textContent)).toEqual([
      'Rental prices by bike and plan, in Vietnamese dong',
      'Rental prices by plan, in Vietnamese dong: Honda N1, Honda N2, and Honda N3',
      'Rental prices by plan, in Vietnamese dong: Honda N4',
    ]);
    unmount();
    renderWithIntl(<PriceBoard models={[1, 2, 3, 4].map((n) => model(n, `Honda N${n}`))} />, {
      locale: 'fr',
    });
    expect(narrow()[0]).toHaveAccessibleName(/Honda N1, Honda N2 et Honda N3$/);
  });

  it('gives each bike the colour and the place it has on the sign', () => {
    const rented = { status: 'BACK_ON' as const, availableFrom: '2027-01-03' };
    renderWithIntl(<PriceBoard models={[{ ...lead, availability: rented }, evo]} />);
    expect(
      within(wide())
        .getAllByRole('rowheader')
        .map((header) => [spoken(header), header.dataset.palette]),
    ).toEqual([
      ['VinFast Evo', 'teal'],
      ['Honda Lead', 'yellow'],
    ]);
  });

  it('leads from each bike to its page', () => {
    renderWithIntl(<PriceBoard models={[lead]} />);
    for (const link of screen.getAllByRole('link', { name: 'Honda Lead' })) {
      expect(link).toHaveAttribute('href', '/bikes/honda-lead');
    }
  });

  it('marks a plan the shop does not offer, in words for a screen reader', () => {
    renderWithIntl(<PriceBoard models={[evo]} />);
    const row = within(wide()).getByRole('row', { name: /VinFast Evo/ });
    expect(within(row).getAllByText('Not offered')).toHaveLength(2);
    expect(within(row).getAllByRole('cell').map(tiles)[0]).toBe('—');
    expect(row).not.toHaveTextContent(/(?<![\d.])0 ₫/);
  });

  it('says that a bike needs no deposit, instead of 0 ₫', () => {
    renderWithIntl(<PriceBoard models={[{ ...lead, depositVnd: 0 }]} />);
    const row = within(wide()).getByRole('row', { name: /Honda Lead/ });
    expect(within(row).getAllByRole('cell').map(tiles).at(-1)).toBe('None');
    expect(row).not.toHaveTextContent(/(?<![\d.])0 ₫/);
  });

  it.each(locales)('has its words in %s', (locale) => {
    const { container } = renderWithIntl(<PriceBoard models={[lead]} />, { locale });
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
      MESSAGES[locale].prices.list.title,
    );
    expect(container.textContent).not.toMatch(/prices\.|\{\w+\}/);
  });

  it('counts a Japanese letter as two, for the labels to fit their column on a phone', () => {
    renderWithIntl(<PriceBoard models={[lead]} />, { locale: 'ja' });
    const label = MESSAGES.ja.bikes.deposit;
    expect(screen.getByRole('region').style.getPropertyValue('--board-label-units')).toBe(
      String(2 * label.length),
    );
  });
});
