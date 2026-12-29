// @vitest-environment node
import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';
import { locales } from '~/config/i18n';
import { MESSAGES } from '~/testing/render';
import { dayText, writeDays } from './day-text';
import { PRICE_DAYS_MAX, PRICE_DAYS_MIN } from './price-days';

const EVERY_DAY = Array.from(
  { length: PRICE_DAYS_MAX - PRICE_DAYS_MIN + 1 },
  (_, index) => PRICE_DAYS_MIN + index,
);

describe('dayText', () => {
  it('keeps the words around the number, and the words of one day apart', () => {
    const text = dayText((n) => (n === 1 ? 'for 1 day' : `for ${n} days`));
    expect(text).toEqual({ one: 'for 1 day', many: ['for ', ' days'] });
    expect([1, 2, 45].map((days) => writeDays(text, days))).toEqual([
      'for 1 day',
      'for 2 days',
      'for 45 days',
    ]);
  });

  it('keeps a text without the number as it is', () => {
    const text = dayText((n) => (n === 1 ? 'day' : 'days'));
    expect(text).toEqual({ one: 'day', many: 'days' });
    expect(writeDays(text, 45)).toBe('days');
  });

  it('is not misled by the digits of a link', () => {
    const link = (n: number) =>
      `https://wa.me/84905123201?text=${encodeURIComponent(`${n} days!`)}`;
    const text = dayText(link);
    for (const days of EVERY_DAY) expect(writeDays(text, days)).toBe(link(days));
  });

  it.each(locales)('writes what the messages write, for every day, in %s', (locale) => {
    const t = createTranslator({
      locale,
      messages: MESSAGES[locale],
      namespace: 'priceSign',
    });
    for (const key of ['days', 'totalFor', 'after', 'message', 'prefill'] as const) {
      const text = dayText((n) => t(key, { n }));
      for (const days of EVERY_DAY) expect(writeDays(text, days), key).toBe(t(key, { n: days }));
    }
  });
});
