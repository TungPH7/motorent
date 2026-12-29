import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';
import type { Locale } from '~/config/i18n';
import { bikeUnitFixture } from '~/testing/msw/public-api';
import { MESSAGES } from '~/testing/render';
import { modelStatus } from './model-status';

const FREE = { status: 'AVAILABLE_TODAY', availableFrom: null } as const;
const FIXING = { status: 'MAINTENANCE', availableFrom: null } as const;
const RENTED = { status: 'BACK_ON', availableFrom: '2027-01-03' } as const;
const OVERDUE = { status: 'BACK_ON', availableFrom: null } as const;
type Availability = typeof FREE | typeof FIXING | typeof RENTED | typeof OVERDUE;

const status = (model: Availability, bikes: Availability[], locale: Locale = 'en') =>
  modelStatus(
    {
      availability: model,
      units: bikes.map((availability) => bikeUnitFixture({ availability })),
    },
    {
      locale,
      now: new Date('2026-12-29T03:00:00Z'),
      t: createTranslator({ locale, messages: MESSAGES[locale], namespace: 'bikes' }),
    },
  );

describe('modelStatus', () => {
  it('counts the bikes free today when there are several', () => {
    expect(status(FREE, [FREE, FREE, FREE, RENTED])).toBe('3 of 4 free today');
    expect(status(FREE, [FREE, RENTED, FIXING])).toBe('1 of 3 free today');
    expect(status(FREE, [FREE, FREE, FREE])).toBe('All 3 free today');
  });

  it('says so when every bike is with a guest', () => {
    expect(status(RENTED, [RENTED, OVERDUE, RENTED])).toBe('All 3 rented out');
  });

  it.each([
    ['en', 'Both free today', 'Both rented out'],
    ['vi', 'Cả hai xe còn hôm nay', 'Cả hai xe đang cho thuê'],
    ['fr', 'Les deux disponibles aujourd’hui', 'Les deux sont louées'],
    ['ko', '두 대 모두 오늘 이용 가능', '두 대 모두 대여 중'],
    ['zh', '两辆今天都可租', '两辆均已租出'],
    ['ja', '2台とも本日ご利用可能', '2台とも貸出中'],
  ] as const)('speaks of two bikes as a pair in %s', (locale, free, rentedOut) => {
    expect(status(FREE, [FREE, FREE], locale)).toBe(free);
    expect(status(RENTED, [RENTED, OVERDUE], locale)).toBe(rentedOut);
  });

  it('does not call a bike in maintenance rented out', () => {
    expect(status(RENTED, [RENTED, FIXING])).toBe('Rented out');
    expect(status(FIXING, [FIXING, FIXING])).toBe('In maintenance');
  });

  it('says the model’s own status for one bike, or none listed', () => {
    expect(status(FREE, [FREE])).toBe('Available today');
    expect(status(RENTED, [RENTED])).toBe('Rented out');
    expect(status(FREE, [])).toBe('Available today');
  });

  it('counts in French, one bike and several', () => {
    expect(status(FREE, [FREE, RENTED, RENTED], 'fr')).toBe('1 sur 3 disponible aujourd’hui');
    expect(status(FREE, [FREE, FREE, RENTED], 'fr')).toBe('2 sur 3 disponibles aujourd’hui');
  });
});
