import type { PublicBikeModel } from '@motorent/contracts/public-site';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Locale } from '~/config/i18n';
import { bikeModelFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { SpecNumbers } from './spec-numbers';

const NO_SPECS = {
  engineCc: null,
  motorWatts: null,
  topSpeedKmh: null,
  storageLiters: null,
  seatHeightMm: null,
  weightKg: null,
  rangeKm: null,
};
const EVO: Partial<PublicBikeModel> = {
  ...NO_SPECS,
  type: 'ELECTRIC',
  topSpeedKmh: 70,
  rangeKm: 165,
  storageLiters: 12,
  motorWatts: 1_500,
};

const show = (overrides: Partial<PublicBikeModel>, locale: Locale = 'en') =>
  renderWithIntl(<SpecNumbers model={bikeModelFixture(overrides)} />, { locale });

/** Each spec as a screen reader says it: its name, then its value. */
const specs = () =>
  screen
    .queryAllByRole('term')
    .map((term) => [term.textContent, term.nextElementSibling?.textContent]);
const giants = () => [...document.querySelectorAll('svg text')].map((text) => text.textContent);

describe('the numbers of a model', () => {
  it('are four giant lines, in the order of the drawing', () => {
    show(EVO);
    expect(screen.getByRole('region', { name: 'Twist and go.' })).toBeInTheDocument();
    expect(specs()).toEqual([
      ['at most', '70 km/h'],
      ['on one charge', '165 km'],
      ['under the seat', '12 L'],
      ['electric motor', '1,500 W'],
    ]);
    expect(giants()).toEqual(['70 km/h', '165 km', '12 L', '1,500 W']);
  });

  it('put the fifth and those after it on plain lines', () => {
    show({ ...EVO, seatHeightMm: 750, weightKg: 99 });
    expect(giants()).toHaveLength(4);
    expect(specs().slice(4)).toEqual([
      ['seat height', '750 mm'],
      ['weight', '99 kg'],
    ]);
  });

  it('leave out what the shop has not filled in', () => {
    show({ ...NO_SPECS, engineCc: 125 });
    expect(specs()).toEqual([['petrol engine', '125 cc']]);
    expect(document.body).not.toHaveTextContent(/null|NaN|undefined/);
  });

  it('keep the words about the ride when no number is known', () => {
    const { container } = show(NO_SPECS);
    expect(screen.getByRole('region', { name: 'Twist and go.' })).toBeInTheDocument();
    expect(container.querySelector('dl')).toBeNull();
  });

  it('speak of a tank, not of a charge, for a petrol bike', () => {
    show({ ...NO_SPECS, type: 'SCOOTER', rangeKm: 200 });
    expect(specs()).toEqual([['on one tank', '200 km']]);
  });

  it.each([
    [{ type: 'ELECTRIC' }, 'Twist and go.', 'An electric scooter with no gears to change.'],
    [{ type: 'SCOOTER' }, 'Twist and go.', 'A petrol scooter with no gears to change.'],
    [{ type: 'MANUAL', engineCc: 114 }, 'Foot gears, no clutch.', 'there is no clutch lever.'],
    [{ type: 'MANUAL', engineCc: 150 }, 'Change gear with your foot.', 'with your foot.'],
    [{ type: 'MANUAL' }, 'Change gear with your foot.', 'with your foot.'],
  ] as const)('stand under how the bike rides: %o', (model, heading, words) => {
    const { container } = show({ ...NO_SPECS, ...model });
    expect(screen.getByRole('heading', { level: 2, name: heading })).toBeInTheDocument();
    expect(container.querySelector('p')).toHaveTextContent(words);
  });

  it.each([
    ['A1', 'You need an A1 motorbike licence to ride it.'],
    ['A', 'You need an A motorbike licence to ride it.'],
  ] as const)('name the licence class %s', (licenseClass, words) => {
    const { container } = show({ licenseClass });
    expect(container).toHaveTextContent(words);
  });

  it('never say that a bike needs no licence', () => {
    const { container } = show({ licenseClass: 'NONE' });
    expect(container).not.toHaveTextContent(/licen[cs]e/i);
  });

  it.each([
    ['fr', '1 500 W', 'moteur électrique'],
    ['vi', '1.500 W', 'động cơ điện'],
    ['ja', '1,500W', '電動モーター'],
    ['zh', '1,500 W', '电机功率'],
    ['ko', '1,500W', '전기 모터'],
  ] as const)('write a number as %s does', (locale, value, name) => {
    show(EVO, locale);
    const [term, shown] = specs()[3] ?? [];
    expect(term).toBe(name);
    // French sets its thousands apart with a narrow space that does not break.
    expect(shown?.replace(/\s/gu, ' ')).toBe(value);
  });
});
