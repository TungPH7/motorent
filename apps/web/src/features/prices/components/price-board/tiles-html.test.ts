import { describe, expect, it } from 'vitest';
import { tilesHtml } from './tiles-html';

const read = (text: string) => {
  const box = document.createElement('div');
  box.innerHTML = tilesHtml(text);
  return [...box.children];
};

describe('tilesHtml', () => {
  it('puts each letter on a tile of its own', () => {
    expect(read('30.000').map((tile) => tile.textContent)).toEqual(['3', '0', '.', '0', '0', '0']);
  });

  it('leaves a bare gap for a space', () => {
    expect(read('À la').map((tile) => tile.hasAttribute('data-space'))).toEqual([
      false,
      true,
      false,
      false,
    ]);
  });

  it('keeps a letter that takes two code units whole', () => {
    expect(read('𠮷a').map((tile) => tile.textContent)).toEqual(['𠮷', 'a']);
  });

  it('writes a sign of HTML as the letter it is', () => {
    const text = `<b>"&'`;
    const tiles = read(text);
    expect(tiles).toHaveLength(text.length);
    expect(tiles.map((tile) => tile.textContent).join('')).toBe(text);
  });
});
