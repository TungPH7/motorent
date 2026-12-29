import { ARTICLE_TITLE_MAX } from '@motorent/contracts/articles';
import { describe, expect, it } from 'vitest';
import { titleFit } from './title-fit';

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

  it('breaks a line where the browser does: after a hyphen, not after one that holds', () => {
    // The same letters, broken otherwise: another line has the hair of room.
    expect(titleFit('Le week-end à moto', true)).toBeUndefined();
    expect(titleFit('Le week\u2011end à moto', true)).toBeLessThan(1);
  });
});
