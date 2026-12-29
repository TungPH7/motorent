import type { PublicBikeModel } from '@motorent/contracts/public-site';
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { locales, type Locale } from '~/config/i18n';
import { bikeModelFixture, siteFixture } from '~/testing/msw/public-api';
import { MESSAGES, renderWithIntl } from '~/testing/render';
import { PricePage } from '../price-page/price-page';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock(),
);

const evo = bikeModelFixture({ slug: 'evo', name: 'VinFast Evo' });
const lead = bikeModelFixture();
const sirius = bikeModelFixture({
  slug: 'sirius',
  name: 'Yamaha Sirius',
  dayVnd: 120_000,
  weekVnd: 700_000,
  monthVnd: 2_000_000,
  hourVnd: 25_000,
});
const SHOP = [evo, lead, sirius];

const page = (models: readonly PublicBikeModel[], locale: Locale) => (
  <PricePage
    models={models}
    locale={locale}
    site={siteFixture()}
    now={new Date('2026-12-13T06:00:00Z')}
  />
);
const show = (models: readonly PublicBikeModel[] = SHOP, locale: Locale = 'en') =>
  renderWithIntl(page(models, locale), { locale });

const plain = (text: string | null | undefined) => (text ?? '').replace(/[\u00a0\u202f]/g, ' ');
const section = () => document.querySelector<HTMLElement>('#prices-late')?.closest('section');
const text = () => plain(section()?.textContent);
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const slices = () => section()?.querySelectorAll('[data-hour]').length;
const leaves = () =>
  [...(section()?.querySelectorAll('[data-leaf]') ?? [])].map((leaf) => leaf.textContent).join('');

describe('LateReturn', () => {
  it('says the three rules, whatever the dial shows', () => {
    show();
    expect(screen.getByRole('region', { name: 'Late return' })).toBe(section());
    expect(
      [...(section()?.querySelectorAll('h3') ?? [])].map((heading) => heading.textContent),
    ).toEqual(['Less than an hour: free', 'Then the hourly price', 'Never more than a day']);
    expect(text()).toContain(
      'For each hour you start: 30.000 ₫ on the Evo and the Lead, 25.000 ₫ on the Sirius.',
    );
  });

  it('shows the first bike for the days on the sign, four in the server’s HTML', () => {
    const html = renderToString(
      <NextIntlClientProvider locale="en" messages={MESSAGES.en}>
        {page(SHOP, 'en')}
      </NextIntlClientProvider>,
    );
    expect(html).toContain('This one shows an Evo rented for 4 days.');
    show();
    expect(text()).toContain('The hand is at 2 h 20 min. That is 3 started hours:');
    expect(text()).toContain('An Evo rented for 4 days, back 2 h 20 min late.');
    expect(text()).toContain('150.000 ₫one day, no more');
    expect(leaves()).toBe('90000');
    expect(slices()).toBe(3);
  });

  it('follows the days: a cheaper day at the month price', () => {
    show();
    press('30 days');
    expect(text()).toContain('This one shows an Evo rented for 30 days.');
    expect(text()).toContain('83.000 ₫one day, no more');
    expect(text()).toContain(
      '3 started hours would cost 90.000 ₫, so you pay the price of one day:',
    );
    expect(leaves()).toBe('83000');
    expect(slices()).toBe(1);
  });

  it('has no slice by the hour when an hour already costs a day', () => {
    show([{ ...evo, hourVnd: 200_000 }]);
    expect(slices()).toBe(0);
    expect(leaves()).toBe('150000');
  });

  it('names the bike the page shows first', () => {
    const rented = { status: 'BACK_ON' as const, availableFrom: '2027-01-03' };
    show([{ ...evo, availability: rented }, lead]);
    expect(text()).toContain('This one shows a Lead rented for 4 days.');
  });

  it('keeps the rules in words without the dial', () => {
    for (const models of [[], [{ ...evo, hourVnd: 0 }]]) {
      const { unmount } = show(models);
      expect(screen.getByText('Never more than a day')).toBeInTheDocument();
      expect(section()?.querySelector('svg')).toBeNull();
      expect(text()).toContain('For each hour you start, the hourly price of your bike.');
      expect(text()).not.toContain('The dial');
      unmount();
    }
  });

  it('drops the dial for days the first bike is not rented for', () => {
    show([{ ...evo, weekVnd: 0 }]);
    expect(section()?.querySelector('svg')).not.toBeNull();
    press('7 days');
    expect(section()?.querySelector('svg')).toBeNull();
    press('3 days');
    expect(section()?.querySelector('svg')).not.toBeNull();
  });

  it('gives a range when the bikes have many hour prices', () => {
    show([evo, sirius, { ...lead, hourVnd: 45_000 }]);
    expect(text()).toContain(
      'For each hour you start: 25.000 to 45.000 ₫, see the Hour column of the price list.',
    );
  });

  it.each(locales)('does not give an hour price to a bike without one in %s', (locale) => {
    const five = [1, 2, 3, 4, 5].map((n) => ({ ...evo, slug: `evo-${n}` }));
    const { hourly } = MESSAGES[locale].prices.late;
    show(five, locale);
    expect(text()).toContain(plain(hourly.text.replace('{prices}', '30.000 ₫')));
    cleanup();
    show([...five, { ...lead, hourVnd: 0 }], locale);
    expect(text()).toContain(plain(hourly.some.replace('{price}', '30.000 ₫')));
    // The words send the reader to the column by the name it has on the board.
    expect(hourly.some).toContain(MESSAGES[locale].prices.list.hour);
  });

  it('writes the shop and its town on the pump', () => {
    show();
    const pump = section()?.querySelector('svg');
    expect(pump).toHaveAttribute('aria-hidden', 'true');
    expect(pump).toHaveTextContent('TIỆM THỬ');
    expect(pump).toHaveTextContent('Da Nang');
  });

  it.each(locales)('has its words in %s', (locale) => {
    show(SHOP, locale);
    expect(text()).toContain(MESSAGES[locale].prices.late.oneDay);
    expect(text()).not.toMatch(/prices\.|\{\w+\}/);
  });
});
