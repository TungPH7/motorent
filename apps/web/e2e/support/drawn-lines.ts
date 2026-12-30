import type { Page } from '@playwright/test';

declare global {
  interface Window {
    __textLines?: (element: Element) => { drawn: number; held: number };
  }
}

/**
 * Gives the page `__textLines(element)`: how many lines its words are drawn in, and how many its box
 * has the height for. A box taller than its words holds an empty line. Call it before `goto`.
 */
export async function countTextLines(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.__textLines = (element) => {
      const { lineHeight, minBlockSize } = getComputedStyle(element);
      const line = parseFloat(lineHeight);
      const middles: number[] = [];
      const texts = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      for (let text = texts.nextNode(); text !== null; text = texts.nextNode()) {
        const range = document.createRange();
        range.selectNodeContents(text);
        for (const { width, top, bottom } of range.getClientRects())
          if (width > 0) middles.push((top + bottom) / 2);
      }
      middles.sort((a, b) => a - b);
      const drawn = middles.filter(
        (middle, index) => index === 0 || middle - (middles[index - 1] ?? 0) > line / 2,
      ).length;
      const height = (element as HTMLElement).offsetHeight;
      // The lead title keeps the room of its place over the photo, as drawn: that is no empty line.
      const isLeast = height <= (parseFloat(minBlockSize) || 0) + 1;
      return { drawn, held: isLeast ? drawn : Math.round(height / line) };
    };
  });
}
