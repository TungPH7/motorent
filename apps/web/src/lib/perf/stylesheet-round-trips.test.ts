import { describe, expect, it } from 'vitest';
import { firstRoundTripBytes, stylesheetOverruns } from './stylesheet-round-trips';

describe('firstRoundTripBytes', () => {
  it('gives each stylesheet its share of a round trip on slow 4G, in whole TCP segments', () => {
    expect(firstRoundTripBytes(3)).toBe(10_220);
    expect(firstRoundTripBytes(4)).toBe(7_300);
    expect(firstRoundTripBytes(5)).toBe(5_840);
  });

  it('never gives more than the first TCP window, however few stylesheets load', () => {
    expect(firstRoundTripBytes(1)).toBe(14_600);
    expect(firstRoundTripBytes(2)).toBe(14_600);
  });
});

describe('stylesheetOverruns', () => {
  // The four stylesheets of the home page in CI run 52005726077 (transfer sizes, headers included).
  const homeBefore = [
    { file: 'static/chunks/3my6_qtxulglx.css', bytes: 2_547 },
    { file: 'static/chunks/2wnzdv-if4e1r.css', bytes: 4_446 },
    { file: 'static/chunks/1_13-oz675o3r.css', bytes: 7_396 },
    { file: 'static/chunks/0rlfgyb5gr6uw.css', bytes: 2_777 },
  ];

  it('names a stylesheet bigger than its share of the first round trip', () => {
    expect(stylesheetOverruns([{ route: '/[locale]/page', stylesheets: homeBefore }])).toEqual([
      {
        route: '/[locale]/page',
        file: 'static/chunks/1_13-oz675o3r.css',
        bytes: 7_396,
        limit: 7_300,
        count: 4,
      },
    ]);
  });

  it('lets the same stylesheet through on a route that loads fewer of them', () => {
    expect(
      stylesheetOverruns([{ route: '/[locale]/prices/page', stylesheets: homeBefore.slice(0, 3) }]),
    ).toEqual([]);
  });

  it('lets through a route without stylesheets', () => {
    expect(stylesheetOverruns([{ route: '/[locale]/[...rest]/page', stylesheets: [] }])).toEqual(
      [],
    );
  });
});
