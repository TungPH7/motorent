import { describe, expect, it } from 'vitest';
import { startsWithVowelSound } from './vowel-sound';

describe('startsWithVowelSound', () => {
  it.each(['Evo', 'Air Blade 125', 'SH 125', 'NVX', 'Exciter'])('takes "an": %s', (name) => {
    expect(startsWithVowelSound(name)).toBe(true);
  });

  it.each(['Lead', 'Sirius', 'PCX', 'Wave', 'Vision', '125', ''])('takes "a": %s', (name) => {
    expect(startsWithVowelSound(name)).toBe(false);
  });
});
