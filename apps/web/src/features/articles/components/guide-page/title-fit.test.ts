// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ARTICLE_TITLE_MAX } from '@motorent/contracts/articles';
import { describe, expect, it } from 'vitest';
import { PLACES, SPACE_EM, STEADY_ROOM_EM, titleFit, TRACKING_EM } from './title-fit';

const QUESTION = 'Which licence do you need to ride in Vietnam?';

describe('titleFit', () => {
  it('leaves the drawn title, and others as short, at the drawn size', () => {
    expect(titleFit('Hai Van Pass, the easy way', true)).toBeUndefined();
    expect(titleFit('My Khe to the Marble Mountains', false)).toBeUndefined();
    expect(titleFit('ハイヴァン峠をらくに走る', true)).toBeUndefined();
  });

  it('sets a longer one smaller, so that it takes about as much of the page', () => {
    const question = titleFit(QUESTION, false) ?? 1;
    const longest = titleFit('a'.repeat(ARTICLE_TITLE_MAX), false) ?? 1;
    expect(question).toBeGreaterThan(0.75);
    expect(question).toBeLessThan(0.9);
    expect(longest).toBeGreaterThan(0.45);
    expect(longest).toBeLessThan(question);
  });

  it('is a little smaller again where a line has a hair of room: the stand-in face would break it', () => {
    // On a wide sheet "Mỹ Khê tới" just fits the first line beside "Từ biển" at the cover's size.
    const fit = titleFit('Từ biển Mỹ Khê tới Ngũ Hành Sơn', true) ?? 1;
    expect(fit).toBeLessThan(0.97);
    expect(fit).toBeGreaterThan(0.85);
  });

  it('counts the room the twin of a headline leaves: no line of it is held empty on a phone', () => {
    expect(titleFit('Đèo Hải Vân, đi theo cách nhẹ nhàng', true)).toBeLessThan(0.85);
  });

  it('breaks a line where the browser does: after a hyphen, not after one that holds', () => {
    // The same letters, broken otherwise: another line has the hair of room.
    const broken = titleFit('Le week-end à moto', true) ?? 1;
    expect(broken).toBeGreaterThan(titleFit('Le week\u2011end à moto', true) ?? 1);
  });
});

describe('the numbers title-fit shares with the stylesheets', () => {
  const read = (path: string) => readFileSync(join(import.meta.dirname, path), 'utf8');
  /** A token's values in the file: the phone's, then the wide sheet's. */
  const values = (css: string, token: string) =>
    [...css.matchAll(new RegExp(`${token}: (-?[\\d.]+)`, 'g'))].map(([, value]) => Number(value));
  const guide = read('guide-tokens.module.css');
  const paper = read('../paper/paper-tokens.module.css');

  it('are the drawn sizes and columns of the tokens', () => {
    const [phone, wide] = values(guide, '--guide-title-column');
    const ends = (places: readonly { size: number; column: number }[]) => [
      places[0],
      places.at(-1),
    ];
    const drawn = (token: string) => {
      const [small, large] = values(guide, token);
      return [
        { size: small, column: phone },
        { size: large, column: wide },
      ];
    };
    expect(ends(PLACES.cover)).toEqual(drawn('--guide-title-size'));
    expect(ends(PLACES.plain)).toEqual(drawn('--guide-plain-size'));
    for (const places of Object.values(PLACES)) expect(places[1]?.size).toBe(places[0]?.size);
  });

  it('are the letter and word spacing of a headline', () => {
    expect(values(paper, '--paper-tracking')[0]).toBe(TRACKING_EM);
    expect(values(paper, '--paper-word-space')[0]).toBe(SPACE_EM);
    expect(values(paper, '--paper-steady-room-headline')[0]).toBe(STEADY_ROOM_EM);
  });
});
