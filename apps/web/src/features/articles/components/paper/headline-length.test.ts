import { ARTICLE_TITLE_MAX } from '@motorent/contracts/articles';
import { describe, expect, it } from 'vitest';
import { headlineLength } from './headline-length';

describe('headlineLength', () => {
  it('leaves the drawn titles at their size, French ones included', () => {
    expect(headlineLength('Twist-and-go or gears: which bike is for you?')).toBeUndefined();
    expect(
      headlineLength('Quel permis faut-il pour conduire une moto au Vietnam ?'),
    ).toBeUndefined();
  });

  it('sets a longer one smaller, down to the longest the shop can write', () => {
    expect(headlineLength('a'.repeat(60))).toBe('medium');
    expect(headlineLength('a'.repeat(ARTICLE_TITLE_MAX))).toBe('long');
  });

  it('counts a letter that fills its square as wider', () => {
    expect(headlineLength('道'.repeat(40))).toBe('medium');
  });
});
