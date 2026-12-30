import { describe, expect, it } from 'vitest';
import { steadyFit, type SteadyFitOptions, type TitleSpot } from './steady-fit';
import { TITLE_FACES } from './title-faces';

const spot = (size: number, column: number, more: Partial<TitleSpot> = {}): TitleSpot => ({
  size,
  column,
  tracking: -0.045,
  ...more,
});
const fitIn = (title: string, spots: TitleSpot[], more: Partial<SteadyFitOptions> = {}) =>
  steadyFit(title, { spots, faces: TITLE_FACES, wordSpace: 0.03, least: 0.94, ...more });

// The lines of each title at each spot were counted in Chromium, in all five faces.
describe('steadyFit', () => {
  it('keeps the drawn size where every face breaks the title into as many lines', () => {
    expect(fitIn('Hai Van Pass, the easy way', [spot(40, 660)])).toBe(1);
    expect(fitIn('My Khe to the Marble Mountains', [spot(54, 732)])).toBe(1);
  });

  it('is a little smaller where a line has a hair of room, and never more than it may', () => {
    // At 27 px two lines in Segoe UI Black, three in the brand face.
    const rules = fitIn('Lanes, lights and helmets: the rules in short', [spot(27, 332)]);
    expect(rules).toBeLessThan(1);
    expect(rules).toBeGreaterThanOrEqual(0.94);
    // At 33 px on a phone two lines in Segoe UI Black, three in the brand face.
    const loop = fitIn('La boucle de la péninsule de Son Tra', [spot(33, 322)]);
    expect(loop).toBeLessThan(1);
    expect(loop).toBeGreaterThanOrEqual(0.94);
  });

  it('takes the largest steady size: a step up, a face breaks the title elsewhere', () => {
    const at = spot(27, 332);
    const fit = fitIn('Lanes, lights and helmets: the rules in short', [at]);
    const larger = { ...at, size: at.size * (fit + 0.01) };
    expect(fitIn('Lanes, lights and helmets: the rules in short', [larger])).toBeLessThan(1);
    expect(
      fitIn('Lanes, lights and helmets: the rules in short', [{ ...at, size: at.size * fit }]),
    ).toBe(1);
  });

  it('starts from the size the title would otherwise have', () => {
    expect(fitIn('Hai Van Pass, the easy way', [spot(40, 660)], { from: 0.82 })).toBe(0.82);
  });

  it('counts what stands round the words of a line', () => {
    const title = 'La boucle de la péninsule de Son Tra';
    const padded = Array.from({ length: 40 }, (_, step) => spot(33, 300 + step));
    const differs = padded.filter(
      (one) => fitIn(title, [one]) !== fitIn(title, [{ ...one, inset: 0.4 }]),
    );
    expect(differs.length).toBeGreaterThan(0);
  });

  it('fits the widest word to its own width where that is not the column', () => {
    // Cut down to that width the title leaves the room of a line free, and is steady as it is.
    const title = 'Lanes, lights and helmets: the rules in short';
    expect(fitIn(title, [spot(27, 332)])).toBeLessThan(1);
    expect(fitIn(title, [spot(27, 332, { wordColumn: 80 })])).toBe(1);
  });

  it('gives up the last spots first where no size is steady in all', () => {
    const title = 'Lanes, lights and helmets: the rules in short';
    const first = spot(27, 332);
    const others = Array.from({ length: 30 }, (_, step) => spot(27, 240 + 7 * step));
    expect(fitIn(title, [first, ...others])).toBe(fitIn(title, [first]));
  });

  it('leaves the letters the device draws itself', () => {
    const narrow = Array.from({ length: 40 }, (_, step) => spot(40, 200 + step));
    for (const one of narrow) {
      expect(fitIn('ハイヴァン峠をらくに走る', [one])).toBe(1);
      expect(fitIn('찾는 질문이 없나요?', [one])).toBe(1);
    }
  });
});
