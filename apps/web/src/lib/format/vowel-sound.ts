/** The capitals whose own names start with a vowel sound: "an SH", "an NVX", but "a PCX". */
const SPELLED_OUT = /^[AEFHILMNORSX][A-Z0-9]*$/;
const CAPITALS = /^[A-Z][A-Z0-9]+$/;
const VOWEL = /^[AEIOU]/i;

/**
 * Whether a bike's name starts with a vowel sound, for the messages of a language whose article
 * depends on it: English says "an Evo" and "a Lead".
 */
export function startsWithVowelSound(name: string): boolean {
  const [word = ''] = name.trim().split(/\s+/);
  return CAPITALS.test(word) ? SPELLED_OUT.test(word) : VOWEL.test(word);
}
