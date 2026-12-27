import { readFileSync } from 'node:fs';

/** A stylesheet's text without its comments. */
export const readCss = (path: string) =>
  readFileSync(path, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

/** Where the block that opens at `start` closes (the index of its closing brace). */
export function closeOf(text: string, start: number): number {
  const open = text.indexOf('{', start);
  let depth = 0;
  for (let at = open; at < text.length; at += 1) {
    if (text[at] === '{') depth += 1;
    if (text[at] === '}') depth -= 1;
    if (depth === 0) return at;
  }
  return text.length;
}

/** The text inside the braces of the block that opens at `start`. */
export const blockAt = (text: string, start: number) =>
  text.slice(text.indexOf('{', start) + 1, closeOf(text, start));

/** Every block opened by `header`, as written: its header, its braces and what they hold. */
export function blocks(text: string, header: string): string[] {
  const found: string[] = [];
  for (let at = text.indexOf(header); at >= 0; at = text.indexOf(header, closeOf(text, at))) {
    found.push(text.slice(at, closeOf(text, at) + 1));
  }
  return found;
}

/** `text` without the blocks opened by `header`. */
export const without = (text: string, header: string) =>
  blocks(text, header).reduce((rest, block) => rest.replace(block, ''), text);

/** The declarations of the rules whose selector list holds `selector` exactly, in `text`. */
export function rulesOf(text: string, selector: string): string {
  return [...text.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, selectors = '']) => selectors.split(',').some((one) => one.trim() === selector))
    .map(([, , body = '']) => body)
    .join('\n');
}
