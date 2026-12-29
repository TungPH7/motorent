import { describe, expect, it } from 'vitest';
import { keepFrenchMarks } from './french-marks';

describe('keepFrenchMarks', () => {
  it('never lets a line start with a mark that follows a space in French', () => {
    expect(keepFrenchMarks('Automatique : quelle moto choisir ?', 'fr')).toBe(
      'Automatique\u00a0: quelle moto choisir\u00a0?',
    );
    expect(keepFrenchMarks('La « loi » !', 'fr')).toBe('La «\u00a0loi\u00a0»\u00a0!');
  });

  it('leaves the other languages as they are written', () => {
    expect(keepFrenchMarks('Which bike ?', 'en')).toBe('Which bike ?');
  });
});
