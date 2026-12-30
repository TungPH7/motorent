import { describe, expect, it } from 'vitest';
import { TITLE_FACES } from './title-faces';

/** How wide the titles run in the browser at weight 900, kerning included, in em. */
const MEASURED = {
  'Hai Van Pass, the easy way': [13.5, 13.57, 13.73, 13.84, 13.92],
  'Lanes, lights and helmets: the rules in short': [22.33, 21.98, 22.21, 22.31, 22.17],
  'What happens if the bike breaks down?': [20.1, 19.87, 19.91, 19.87, 19.98],
  'La boucle de la péninsule de Son Tra': [18.36, 18.29, 18.61, 18.57, 18.63],
  'Một vòng bán đảo Sơn Trà': [13.24, 13.41, 13.36, 13.37, 13.44],
  'Đường nước': [6.32, 6.29, 6.63, 6.2, 6.32],
};

describe('TITLE_FACES', () => {
  it('knows how wide a title runs in each face, before and after the brand face comes', () => {
    for (const [title, widths] of Object.entries(MEASURED)) {
      widths.forEach((em, face) => {
        const [narrowest, widest] = TITLE_FACES.slice(face * 2, face * 2 + 2).map(
          ({ textEm, stretch }) => textEm(title) * stretch,
        );
        expect(narrowest, `${title}, face ${face}`).toBeLessThanOrEqual(em * 1.002);
        expect(widest, `${title}, face ${face}`).toBeGreaterThanOrEqual(em * 0.998);
        expect(widest, `${title}, face ${face}`).toBeLessThan(em * 1.02);
      });
    }
  });

  it('takes a letter it does not know, and one of the device, for a square', () => {
    for (const { textEm } of TITLE_FACES) expect(textEm('海…')).toBe(2);
  });

  it('counts the horn of an ơ and an ư, and no other accent', () => {
    for (const { textEm } of TITLE_FACES) expect(textEm('ế')).toBe(textEm('e'));
    expect(TITLE_FACES.some(({ textEm }) => textEm('Ư') > textEm('U'))).toBe(true);
  });
});
