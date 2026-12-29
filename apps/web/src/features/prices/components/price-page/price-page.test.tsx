import type { PublicBikeModel, Rates } from '@motorent/contracts/public-site';
import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { locales, type Locale } from '~/config/i18n';
import { channelsOn } from '~/testing/chat-fixtures';
import { bikeModelFixture, siteFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { PRICE_SIGN_ID } from '../price-sign/price-sign-id';
import { PricePage, type PricePageProps } from './price-page';

const NOW = new Date('2026-12-13T06:00:00Z');
const RATES: Rates = {
  base: 'VND',
  perVnd: { USD: 0.000039, EUR: 0.000036, KRW: 0.0515, JPY: 0.00625, CNY: 0.000257 },
  fetchedAt: '2026-12-13T00:00:00.000Z',
};
const evo = bikeModelFixture({ slug: 'evo', name: 'VinFast Evo' });
const lead = bikeModelFixture({ slug: 'lead', name: 'Honda Lead' });
const sirius = bikeModelFixture({
  slug: 'sirius',
  name: 'Yamaha Sirius',
  dayVnd: 120_000,
  weekVnd: 700_000,
  monthVnd: 2_000_000,
});
const SHOP = [evo, lead, sirius];
const SITE = siteFixture({ rates: RATES, chatChannels: channelsOn('WHATSAPP', 'ZALO') });

function renderPage(
  models: readonly PublicBikeModel[] = SHOP,
  { locale = 'en', ...props }: Partial<PricePageProps> & { locale?: Locale } = {},
) {
  return renderWithIntl(
    <PricePage models={models} locale={locale} site={SITE} now={NOW} {...props} />,
    { locale },
  );
}

const plain = (text: string | null | undefined) => (text ?? '').replace(/[\u00a0\u202f]/g, ' ');
const rows = () => within(screen.getByRole('list')).getAllByRole('listitem');
/** The digits a row's leaves lie on once every flap has turned. */
const shown = (row: HTMLElement | undefined) =>
  [...(row?.querySelectorAll('[data-leaf]') ?? [])]
    .map((leaf) => leaf.firstElementChild?.textContent || '_')
    .join('');
/** What a screen reader reads of a row. */
const sentence = (row: HTMLElement | undefined) =>
  plain(row?.querySelector('[data-sentence]')?.textContent);
const press = (name: string, times = 1) => {
  for (let time = 0; time < times; time += 1) fireEvent.click(screen.getByRole('button', { name }));
};
const wait = (ms: number) => {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
};
const heading = () => screen.getByText(/^Total for \d+ days?$/).textContent;

afterEach(() => {
  vi.useRealTimers();
});

describe('PricePage', () => {
  it('shows every total for four days before anyone chooses', () => {
    renderPage();
    expect(screen.getByRole('heading', { level: 1, name: 'Prices' })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(heading()).toBe('Total for 4 days');
    expect(rows().map(shown)).toEqual(['_600000', '_600000', '_480000']);
    expect(rows().map(sentence)).toEqual([
      'VinFast Evo: 600.000 ₫, ≈ US$23, for 4 days',
      'Honda Lead: 600.000 ₫, ≈ US$23, for 4 days',
      'Yamaha Sirius: 480.000 ₫, ≈ US$19, for 4 days',
    ]);
    expect(screen.getByText('6 days cost the same as 7')).toBeInTheDocument();
  });

  it('gives each bike the colour and the place it has on the bikes page', () => {
    const rented = { status: 'BACK_ON' as const, availableFrom: '2027-01-03' };
    renderPage([{ ...evo, availability: rented }, lead, sirius]);
    expect(rows().map((row) => [sentence(row).split(':')[0], row.dataset.palette])).toEqual([
      ['Honda Lead', 'teal'],
      ['Yamaha Sirius', 'orange'],
      ['VinFast Evo', 'yellow'],
    ]);
  });

  it('counts the days up and down, and stops at 1 and at 90', () => {
    renderPage();
    press('One day more');
    expect(rows().map(shown)).toEqual(['_750000', '_750000', '_600000']);
    press('One day less', 4);
    expect(heading()).toBe('Total for 1 day');
    const less = screen.getByRole('button', { name: 'One day less' });
    expect(less).toHaveAttribute('aria-disabled', 'true');
    press('One day less');
    expect(heading()).toBe('Total for 1 day');
    press('30 days');
    press('One day more', 70);
    expect(heading()).toBe('Total for 90 days');
    expect(screen.getByRole('button', { name: 'One day more' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(less).not.toHaveAttribute('aria-disabled');
    expect(shown(rows()[0])).toBe('7500000');
  });

  it('jumps to 1, 3, 7, 14 or 30 days', () => {
    renderPage();
    for (const [name, total] of [
      ['1 day', '_150000'],
      ['3 days', '_450000'],
      ['7 days', '_900000'],
      ['14 days', '1800000'],
      ['30 days', '2500000'],
    ] as const) {
      press(name);
      expect(shown(rows()[0]), name).toBe(total);
    }
  });

  it('works from the keyboard', async () => {
    const { user } = renderPage();
    await user.tab();
    expect(screen.getByRole('button', { name: 'One day less' })).toHaveFocus();
    await user.tab();
    await user.keyboard('{Enter}{ }');
    expect(heading()).toBe('Total for 6 days');
    await user.tab();
    expect(screen.getByRole('button', { name: '1 day' })).toHaveFocus();
  });

  it('is on the last number after many quick taps', () => {
    renderPage();
    press('One day more', 41);
    expect(heading()).toBe('Total for 45 days');
    expect(rows().map(shown)).toEqual(['3750000', '3750000', '3000000']);
    expect(screen.getByText('Charged at the month price')).toBeInTheDocument();
  });

  describe('while the button is held', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });
    const more = () => screen.getByRole('button', { name: 'One day more' });

    it('counts on until it is let go, and the click that ends the hold adds nothing', () => {
      renderPage();
      fireEvent.pointerDown(more(), { button: 0 });
      wait(2_000);
      fireEvent.pointerUp(more());
      const held = heading();
      expect(held).not.toBe('Total for 4 days');
      fireEvent.click(more(), { detail: 1 });
      wait(2_000);
      expect(heading()).toBe(held);
      fireEvent.click(more(), { detail: 1 });
      expect(heading()).not.toBe(held);
    });

    it('counts a short press once', () => {
      renderPage();
      fireEvent.pointerDown(more(), { button: 0 });
      wait(100);
      fireEvent.pointerUp(more());
      fireEvent.click(more(), { detail: 1 });
      wait(2_000);
      expect(heading()).toBe('Total for 5 days');
    });

    it('stops when the finger slides off, and a later press counts again', () => {
      renderPage();
      fireEvent.pointerDown(more(), { button: 0 });
      wait(1_000);
      fireEvent.pointerLeave(more());
      const held = heading();
      wait(2_000);
      expect(heading()).toBe(held);
      press('One day more');
      expect(heading()).not.toBe(held);
    });

    it('adds nothing when the mouse comes back to let go after a hold', () => {
      renderPage();
      fireEvent.pointerDown(more(), { button: 0 });
      wait(1_000);
      fireEvent.pointerLeave(more());
      const held = heading();
      fireEvent.pointerUp(more());
      fireEvent.click(more(), { detail: 1 });
      expect(heading()).toBe(held);
      fireEvent.pointerDown(more(), { button: 0 });
      fireEvent.pointerUp(more());
      fireEvent.click(more(), { detail: 1 });
      expect(heading()).not.toBe(held);
    });

    it('stops under a finger that slides off, which the browser keeps on the button', () => {
      renderPage();
      vi.spyOn(more(), 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 100, 52, 52));
      fireEvent.pointerDown(more(), { button: 0, clientX: 120, clientY: 120 });
      fireEvent.pointerMove(more(), { buttons: 1, clientX: 130, clientY: 125 });
      wait(1_000);
      const counting = heading();
      expect(counting).not.toBe('Total for 4 days');
      fireEvent.pointerMove(more(), { buttons: 1, clientX: 130, clientY: 160 });
      wait(2_000);
      expect(heading()).toBe(counting);
    });

    it('stops when the window loses the visitor, who lets go somewhere else', () => {
      renderPage();
      fireEvent.pointerDown(more(), { button: 0 });
      wait(1_000);
      const held = heading();
      expect(held).not.toBe('Total for 4 days');
      fireEvent.blur(window);
      wait(2_000);
      expect(heading()).toBe(held);
      // The next press is a new one.
      fireEvent.pointerDown(more(), { button: 0 });
      fireEvent.pointerUp(more());
      fireEvent.click(more(), { detail: 1 });
      expect(heading()).not.toBe(held);
    });

    it('stops when the pointer comes over it with no button down: the release was lost', () => {
      renderPage();
      vi.spyOn(more(), 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 100, 52, 52));
      fireEvent.pointerDown(more(), { button: 0, clientX: 120, clientY: 120 });
      wait(1_000);
      const held = heading();
      expect(held).not.toBe('Total for 4 days');
      fireEvent.pointerMove(more(), { buttons: 0, clientX: 121, clientY: 120 });
      wait(2_000);
      expect(heading()).toBe(held);
    });

    it('leaves no timer behind when the page goes away', () => {
      const { unmount } = renderPage();
      press('One day more');
      fireEvent.pointerDown(more(), { button: 0 });
      wait(900);
      expect(vi.getTimerCount()).toBeGreaterThan(0);
      unmount();
      expect(vi.getTimerCount()).toBe(0);
    });
  });

  it('tells a screen reader the totals once the visitor has stopped for 400 ms', () => {
    vi.useFakeTimers();
    renderPage();
    expect(screen.getByRole('list')).toHaveAttribute('aria-live', 'polite');
    press('One day more');
    wait(399);
    press('One day more');
    wait(399);
    expect(sentence(rows()[0])).toBe('VinFast Evo: 600.000 ₫, ≈ US$23, for 4 days');
    wait(1);
    expect(sentence(rows()[0])).toBe('VinFast Evo: 900.000 ₫, ≈ US$35, for 6 days');
  });

  it('gives every row an eighth leaf when one total needs it', () => {
    renderPage([evo, { ...sirius, monthVnd: 4_000_000 }]);
    expect(rows().map(shown)).toEqual(['__600000', '__480000']);
    press('30 days');
    press('One day more', 60);
    expect(rows().map(shown)).toEqual(['_7500000', '12000000']);
  });

  it('uses low rows from four bikes on', () => {
    const { container, unmount } = renderPage();
    expect(container.querySelector('main')).not.toHaveAttribute('data-dense');
    unmount();
    const four = renderPage([...SHOP, { ...lead, slug: 'vision', name: 'Honda Vision' }]);
    expect(four.container.querySelector('main')).toHaveAttribute('data-dense', 'true');
  });

  it('asks the guest to write for a total the shop has no price for', () => {
    renderPage([evo, { ...lead, weekVnd: 0, monthVnd: 0 }]);
    expect(shown(rows()[1])).toBe('_600000');
    press('7 days');
    expect(shown(rows()[1])).toBe('_______');
    expect(within(rows()[1] as HTMLElement).getByText('Ask us')).toBeInTheDocument();
    expect(within(rows()[1] as HTMLElement).queryByText(/^≈/)).toBeNull();
    expect(shown(rows()[0])).toBe('_900000');
  });

  it('parks a bike by the sign, a picture without words, when there is a photo', () => {
    const { container, unmount } = renderPage();
    expect(container.querySelector('img')).toBeNull();
    unmount();
    const bike = { src: '/photos/bike.jpg', style: {}, cutOut: true };
    const photo = renderPage(SHOP, { bike }).container.querySelector('img');
    expect(photo).toHaveAttribute('alt', '');
    // A phone does not show it, and must not fetch it.
    expect(photo).toHaveAttribute('loading', 'lazy');
  });

  it('writes the shop on the cap in wide capitals only when they have all its letters', () => {
    const cap = (shopName: string) => {
      const site = { ...SITE, shopName, shortName: shopName };
      const { container, unmount } = renderPage(SHOP, { site });
      const wide = container.querySelector('[data-wide]')?.textContent;
      unmount();
      return wide;
    };
    expect(cap('Test Rental')).toBe('Test Rental');
    expect(cap('Tiệm Thử')).toBeUndefined();
  });

  it('marks a name on the cap that a phone writes small', () => {
    const small = (shopName: string) => {
      const site = { ...SITE, shopName, shortName: shopName };
      const { container, unmount } = renderPage(SHOP, { site });
      const marked = container.querySelector('[data-small]') !== null;
      unmount();
      return marked;
    };
    expect(small('Motorent')).toBe(false);
    expect(small('Da Nang Rental')).toBe(true);
    expect(small('Tiệm Cho Thuê Xe Máy Đà Nẵng 9')).toBe(true);
  });

  it('names its sign, for the chat dock to give way to', () => {
    const { container } = renderPage();
    expect(container.querySelector(`#${PRICE_SIGN_ID}`)).toContainElement(rows()[0] ?? null);
  });

  it('says so to a screen reader too', () => {
    vi.useFakeTimers();
    renderPage([{ ...lead, weekVnd: 0, monthVnd: 0 }]);
    press('7 days');
    wait(400);
    expect(sentence(rows()[0])).toBe('Honda Lead: ask us about 7 days');
  });

  it('leaves the estimate out without rates and in Vietnamese', () => {
    const { unmount } = renderPage(SHOP, { site: { ...SITE, rates: null } });
    expect(rows()[0]).not.toHaveTextContent('≈');
    expect(sentence(rows()[0])).toBe('VinFast Evo: 600.000 ₫ for 4 days');
    unmount();
    renderPage(SHOP, { locale: 'vi' });
    expect(rows()[0]).not.toHaveTextContent('≈');
  });

  it.each(locales)('has its words in %s, one h1 and no key left untranslated', (locale) => {
    const { container } = renderPage(SHOP, { locale });
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(container.textContent).not.toMatch(/priceSign\.|\{\w+\}/);
  });

  describe('the message button', () => {
    const message = () => screen.getByRole('link', { name: /^Message us about/ });
    const text = () => new URL(message().getAttribute('href') ?? '').searchParams.get('text');

    it('opens the shop’s chat app with the days chosen', () => {
      renderPage();
      expect(message()).toHaveAccessibleName('Message us about 4 days');
      expect(text()).toBe("Hello! I'd like to rent a motorbike for 4 days.");
      press('14 days');
      expect(message()).toHaveAccessibleName('Message us about 14 days');
      expect(message().getAttribute('href')).toMatch(/^https:\/\/wa\.me\/84905000111\?text=/);
      expect(text()).toBe("Hello! I'd like to rent a motorbike for 14 days.");
      press('1 day');
      expect(text()).toBe("Hello! I'd like to rent a motorbike for 1 day.");
    });

    it('opens the plain chat of an app that takes no text', () => {
      renderPage(SHOP, { site: { ...SITE, chatChannels: channelsOn('ZALO') } });
      press('14 days');
      expect(message()).toHaveAttribute('href', 'https://zalo.me/0905000111');
    });

    it('opens the WeChat sheet when that is the shop’s app', async () => {
      const { user } = renderPage(SHOP, { site: { ...SITE, chatChannels: channelsOn('WECHAT') } });
      await user.click(screen.getByRole('button', { name: 'Message us about 4 days' }));
      expect(screen.getByRole('dialog', { name: 'Add us on WeChat' })).toBeInTheDocument();
    });

    it('calls the shop when no chat app is on, and is gone without a phone', () => {
      const { unmount } = renderPage(SHOP, { site: { ...SITE, chatChannels: [] } });
      expect(screen.getByRole('link', { name: 'Call us' })).toHaveAttribute(
        'href',
        'tel:+84905000111',
      );
      unmount();
      renderPage(SHOP, { site: { ...SITE, chatChannels: [], phone: '' } });
      expect(document.querySelector(`#${PRICE_SIGN_ID} a`)).toBeNull();
    });
  });

  it('with no bike to price, keeps its title and invites the guest to write', () => {
    renderPage([]);
    expect(screen.getByRole('heading', { level: 1, name: 'Prices' })).toBeInTheDocument();
    expect(screen.getByText(/^No bikes to show right now/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Message us' })).toHaveAttribute(
      'href',
      expect.stringContaining('https://wa.me/84905000111?text='),
    );
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('has the price list, delivery and late returns under the sign, in that order', () => {
    renderPage();
    const main = within(screen.getByRole('main'));
    expect(
      main.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent),
    ).toEqual(['How many days?', 'Full price list', 'Delivery', 'Late return']);
  });

  it('keeps delivery and late returns, without a price list, when there is no bike', () => {
    renderPage([]);
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(2);
  });
});
