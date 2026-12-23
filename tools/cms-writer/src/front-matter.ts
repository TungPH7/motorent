/** The fields at the top of a draft file, in the order `show` writes them. */
export const FRONT_MATTER_KEYS = ['title', 'slug', 'description'] as const;
type FrontMatterKey = (typeof FRONT_MATTER_KEYS)[number];

const FENCE = '---';
const KEY_LINE = /^([A-Za-z_]+):(?: (.*))?$/;
const QUOTE = '"';

export interface DraftFields {
  title: string;
  slug: string;
  description: string;
}

export interface Draft extends DraftFields {
  /** The Markdown after the front matter. */
  markdown: string;
  /** Line of the whole file where `markdown` starts, so a Markdown line maps to a file line. */
  markdownStartLine: number;
}

export type FrontMatterProblem =
  | 'missing-open'
  | 'missing-close'
  | 'bad-line'
  | 'unknown-key'
  | 'duplicate-key'
  | 'missing-key'
  | 'bad-value';

export type DraftFileResult =
  { ok: true; draft: Draft } | { ok: false; line: number; reason: FrontMatterProblem };

function isKey(word: string): word is FrontMatterKey {
  return FRONT_MATTER_KEYS.some((key) => key === word);
}

/** A value in quotes is JSON text (so it can keep edge spaces); any other is the text trimmed. */
function readValue(raw: string): string | null {
  const text = raw.trim();
  if (!text.startsWith(QUOTE)) return text;
  try {
    const parsed: unknown = JSON.parse(text);
    return typeof parsed === 'string' ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Reads a draft file: front matter (`title`, `slug`, `description`, each present, an empty slug is
 * allowed) between two `---` lines, then Markdown.
 */
export function parseDraftFile(text: string): DraftFileResult {
  const lines = text.split(/\r?\n/);
  if (lines[0]?.trim() !== FENCE) return { ok: false, line: 1, reason: 'missing-open' };
  const close = lines.findIndex((line, index) => index > 0 && line.trim() === FENCE);
  if (close === -1) return { ok: false, line: 1, reason: 'missing-close' };

  const found: Partial<Record<FrontMatterKey, string>> = {};
  for (let index = 1; index < close; index += 1) {
    const no = index + 1;
    const match = KEY_LINE.exec(lines[index] ?? '');
    if (match === null) return { ok: false, line: no, reason: 'bad-line' };
    const key = match[1] ?? '';
    if (!isKey(key)) return { ok: false, line: no, reason: 'unknown-key' };
    if (found[key] !== undefined) return { ok: false, line: no, reason: 'duplicate-key' };
    const value = readValue(match[2] ?? '');
    if (value === null) return { ok: false, line: no, reason: 'bad-value' };
    found[key] = value;
  }
  const { title, slug, description } = found;
  if (title === undefined || slug === undefined || description === undefined) {
    return { ok: false, line: close + 1, reason: 'missing-key' };
  }
  return {
    ok: true,
    draft: {
      title,
      slug,
      description,
      markdown: lines.slice(close + 1).join('\n'),
      markdownStartLine: close + 2,
    },
  };
}

function writeValue(value: string): string {
  const plain = value === value.trim() && !value.startsWith(QUOTE) && !/[\r\n]/.test(value);
  return plain ? value : JSON.stringify(value);
}

/** The text of a draft file: what `show` prints and `parseDraftFile` reads back. */
export function formatDraftFile(draft: DraftFields & { markdown: string }): string {
  const head = [
    FENCE,
    ...FRONT_MATTER_KEYS.map(
      (key) => `${key}:${draft[key] === '' ? '' : ` ${writeValue(draft[key])}`}`,
    ),
    FENCE,
  ];
  const body =
    draft.markdown === '' || draft.markdown.endsWith('\n') ? draft.markdown : `${draft.markdown}\n`;
  return `${head.join('\n')}\n${body}`;
}
