const SPACE = ' ';
const ENTITIES: Readonly<Record<string, string>> = { '&': '&amp;', '<': '&lt;', '>': '&gt;' };

/**
 * The tiles of a text as HTML, one letter each. A string and not elements: a page holds up to 150
 * letters for each bike, and as elements every one is sent a second time, in the data React starts
 * from, and walked again when it does. The tag is short for the same reason.
 */
export const tilesHtml = (text: string): string =>
  [...text]
    .map((letter) =>
      letter === SPACE ? '<i data-space> </i>' : `<i>${ENTITIES[letter] ?? letter}</i>`,
    )
    .join('');
