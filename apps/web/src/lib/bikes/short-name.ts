/**
 * A model's name without its brand, as the shop says it: "VinFast Evo" is the "Evo". A name of one
 * word stays whole.
 */
export function shortName(name: string): string {
  const words = name.trim().split(/\s+/);
  return words.length > 1 ? words.slice(1).join(' ') : (words[0] ?? '');
}
