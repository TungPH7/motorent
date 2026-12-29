import { describe, expect, it } from 'vitest';
import { hourPrices } from './hour-prices';

const bike = (name: string, hourVnd: number) => ({ name, hourVnd });

describe('hourPrices', () => {
  it('groups the bikes by their hour price, in the page’s order', () => {
    expect(
      hourPrices([
        bike('VinFast Evo', 30_000),
        bike('Yamaha Sirius', 25_000),
        bike('Honda Lead', 30_000),
      ]),
    ).toEqual({
      kind: 'groups',
      groups: [
        { hourVnd: 30_000, names: ['Evo', 'Lead'] },
        { hourVnd: 25_000, names: ['Sirius'] },
      ],
    });
  });

  it('names no bike when they all cost the same', () => {
    expect(hourPrices([bike('VinFast Evo', 30_000), bike('Honda Lead', 30_000)])).toEqual({
      kind: 'same',
      hourVnd: 30_000,
    });
  });

  it('gives a range from three prices, or from four bikes on two', () => {
    const three = [bike('A A', 30_000), bike('B B', 25_000), bike('C C', 45_000)];
    expect(hourPrices(three)).toEqual({ kind: 'range', lowVnd: 25_000, highVnd: 45_000 });
    const four = [
      bike('A A', 30_000),
      bike('B B', 25_000),
      bike('C C', 25_000),
      bike('D D', 25_000),
    ];
    expect(hourPrices(four)).toEqual({ kind: 'range', lowVnd: 25_000, highVnd: 30_000 });
  });

  it('tells one price for all from one price for the bikes rented by the hour', () => {
    const four = ['A A', 'B B', 'C C', 'D D'].map((name) => bike(name, 30_000));
    expect(hourPrices(four)).toEqual({ kind: 'same', hourVnd: 30_000 });
    expect(hourPrices([...four, bike('E E', 0)])).toEqual({ kind: 'some', hourVnd: 30_000 });
  });

  it('leaves out a bike that is not rented by the hour, and is null without any', () => {
    expect(hourPrices([bike('VinFast Evo', 0), bike('Honda Lead', 30_000)])).toEqual({
      kind: 'groups',
      groups: [{ hourVnd: 30_000, names: ['Lead'] }],
    });
    expect(hourPrices([bike('VinFast Evo', 0)])).toBeNull();
    expect(hourPrices([])).toBeNull();
  });
});
