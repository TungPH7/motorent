import type { ModelAvailability } from '@motorent/contracts/availability';
import { describe, expect, it } from 'vitest';
import { bikeModelFixture } from '~/testing/msw/public-api';
import { posterOrder, posterPalette, posterRows } from './poster-order';

const FREE: ModelAvailability = { status: 'AVAILABLE_TODAY', availableFrom: null };
const FIXING: ModelAvailability = { status: 'MAINTENANCE', availableFrom: null };
const RENTED: ModelAvailability = {
  status: 'BACK_ON',
  availableFrom: '2027-01-03T00:00:00.000Z',
};

const order = (bikes: Record<string, ModelAvailability>) =>
  posterOrder(
    Object.entries(bikes).map(([slug, availability]) => bikeModelFixture({ slug, availability })),
  ).map(({ model, palette }) => [model.slug, palette]);

describe('posterOrder', () => {
  it('gives the bikes the colours in turn', () => {
    expect(order({ evo: FREE, lead: FREE, sirius: FREE })).toEqual([
      ['evo', 'yellow'],
      ['lead', 'teal'],
      ['sirius', 'orange'],
    ]);
  });

  it('puts the free bikes first, and a bike that moves back keeps its colour', () => {
    expect(order({ evo: FREE, lead: RENTED, sirius: FREE })).toEqual([
      ['evo', 'yellow'],
      ['sirius', 'orange'],
      ['lead', 'teal'],
    ]);
    expect(order({ evo: FIXING, lead: RENTED, sirius: FREE }).map(([slug]) => slug)).toEqual([
      'sirius',
      'evo',
      'lead',
    ]);
  });

  it('never puts two posters of one colour side by side', () => {
    const colours = order({ a: FREE, b: RENTED, c: RENTED, d: FREE, e: FREE }).map(([, c]) => c);
    expect(colours).toHaveLength(5);
    colours.slice(1).forEach((colour, index) => expect(colour).not.toBe(colours[index]));
  });
});

describe('posterPalette', () => {
  it('is the colour the model has on the bikes page', () => {
    const models = Object.entries({ evo: FREE, lead: RENTED, sirius: FIXING, vision: FREE }).map(
      ([slug, availability]) => bikeModelFixture({ slug, availability }),
    );
    for (const { model, palette } of posterOrder(models)) {
      expect(posterPalette(models, model.slug), model.slug).toBe(palette);
    }
  });
});

describe('posterRows', () => {
  it.each([
    [0, []],
    [1, [1]],
    [3, [3]],
    [4, [2, 2]],
    [5, [3, 2]],
    [7, [3, 2, 2]],
  ])('sets %i posters in rows of %j', (count, sizes) => {
    const rows = posterRows(Array.from({ length: count }, (_, index) => index));
    expect(rows.map((row) => row.length)).toEqual(sizes);
    expect(rows.flat()).toEqual(Array.from({ length: count }, (_, index) => index));
  });
});
