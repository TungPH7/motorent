import type { PublicBikeModel, Rates } from '@motorent/contracts/public-site';
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Locale } from '~/config/i18n';
import { bikeModelFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { PriceBars } from './price-bars';

const NOW = new Date('2026-12-29T06:00:00Z');
const RATES: Rates = {
  base: 'VND',
  perVnd: { USD: 0.000039, EUR: 0.000033, KRW: 0.05, JPY: 0.006, CNY: 0.00026 },
  fetchedAt: NOW.toISOString(),
};

function show(
  overrides: Partial<PublicBikeModel> = {},
  { locale = 'en', rates = RATES }: { locale?: Locale; rates?: Rates | null } = {},
) {
  return renderWithIntl(
    <PriceBars model={bikeModelFixture(overrides)} locale={locale} rates={rates} now={NOW} />,
    { locale },
  );
}
const LESS = 'Keep it longer, pay less a day.';
/** The words of each, whatever kind of space stands between them. */
const texts = (elements: Element[]) =>
  elements.map(({ textContent }) => textContent.replace(/\s+/g, ' ').trim());
const rows = () => screen.getAllByRole('listitem');
const shares = () => rows().map((row) => row.style.getPropertyValue('--share'));

describe('the price bars', () => {
  it('say each plan, its price, what that is a day and its estimate', () => {
    show();
    const section = screen.getByRole('region', { name: LESS });
    expect(within(section).getByRole('heading', { level: 2, name: LESS })).toBeInTheDocument();
    expect(texts(rows())).toEqual([
      'A day 150.000 ₫ ≈ US$6',
      'A week 900.000 ₫ 128.571 ₫ a day ≈ US$35',
      'A month 2.500.000 ₫ 83.333 ₫ a day ≈ US$98',
    ]);
  });

  it('are as long as the price of one day', () => {
    show();
    expect(shares()).toEqual(['100%', '85.7%', '55.6%']);
  });

  it('leave out a plan the shop does not offer', () => {
    show({ weekVnd: 0 });
    expect(rows()).toHaveLength(2);
    expect(screen.getByRole('region', { name: LESS })).not.toHaveTextContent('A week');
  });

  it.each([
    ['a week costs as much a day', { weekVnd: 1_050_000 }],
    ['a month costs more a day than a week', { weekVnd: 500_000 }],
    ['only the day is offered', { weekVnd: 0, monthVnd: 0 }],
    ['the shop has no price for a day', { dayVnd: 0 }],
  ])('promise nothing when %s', (_, prices) => {
    show(prices);
    expect(screen.getByRole('region', { name: 'Prices' })).toBeInTheDocument();
    expect(screen.queryByText(LESS)).not.toBeInTheDocument();
  });

  it('are never longer than the page when a longer plan costs more a day', () => {
    show({ weekVnd: 2_100_000 });
    expect(shares()).toEqual(['50%', '100%', '27.8%']);
  });

  it('show dong alone without rates', () => {
    show({}, { rates: null });
    expect(texts(rows())).toEqual([
      'A day 150.000 ₫',
      'A week 900.000 ₫ 128.571 ₫ a day',
      'A month 2.500.000 ₫ 83.333 ₫ a day',
    ]);
  });

  it('end with the deposit and the price of an extra hour', () => {
    const { container } = show();
    expect(container).toHaveTextContent('Deposit 2.000.000 ₫. An extra hour costs 30.000 ₫.');
    expect(texts([...container.querySelectorAll('b')])).toEqual(
      expect.arrayContaining(['2.000.000 ₫', '30.000 ₫']),
    );
  });

  it('say that there is no deposit, and nothing of an hour the shop does not price', () => {
    const { container } = show({ depositVnd: 0, hourVnd: 0 });
    expect(container).toHaveTextContent('No deposit.');
    expect(container).not.toHaveTextContent(/extra hour|(?<![\d.])0 ₫/);
  });

  it('do not show without a price', () => {
    const { container } = show({ dayVnd: 0, weekVnd: 0, monthVnd: 0 });
    expect(container).toBeEmptyDOMElement();
  });

  it('write the amounts the same in French, and the rest in its words', () => {
    show({}, { locale: 'fr' });
    expect(
      screen.getByRole('region', { name: 'Gardez-la plus longtemps, payez moins par jour.' }),
    ).toBeInTheDocument();
    expect(rows()[1]).toHaveTextContent('À la semaine 900.000 ₫ 128.571 ₫ par jour ≈ 30 €');
  });
});
