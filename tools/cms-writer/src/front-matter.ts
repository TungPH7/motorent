/** The fields at the top of a draft file, in the order `show` writes them. */
export const FRONT_MATTER_KEYS = ['title', 'slug', 'description'] as const;
type FrontMatterKey = (typeof FRONT_MATTER_KEYS)[number];
/** Optional field of a non-Vietnamese tab: the Vietnamese revision the translation was made from. */
export const VI_REVISION_KEY = 'viRevision';
/** Field of every tab: the revision of the tab when it was read, or `new` for a tab not saved yet. */
export const REVISION_KEY = 'revision';
const NEW_TAB = 'new';
const NON_NEGATIVE_INTEGER = /^\d+$/;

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
  /** The revision of this tab when it was read; null for `new` (a tab not saved yet). */
  revision?: number | null;
  /** Line of the `revision` field, for messages. */
  revisionLine?: number;
  /** The Vietnamese revision this tab was written from, when the file says so. */
  viRevision?: number;
  /** Line of the `viRevision` field, for messages. */
  viRevisionLine?: number;
}

export type FrontMatterProblem =
  | 'missing-open'
  | 'missing-close'
  | 'bad-line'
  | 'unknown-key'
  | 'duplicate-key'
  | 'missing-key'
  | 'bad-value'
  | 'bad-revision';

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
  let revision: number | null | undefined;
  let revisionLine: number | undefined;
  let viRevision: number | undefined;
  let viRevisionLine: number | undefined;
  for (let index = 1; index < close; index += 1) {
    const no = index + 1;
    const match = KEY_LINE.exec(lines[index] ?? '');
    if (match === null) return { ok: false, line: no, reason: 'bad-line' };
    const key = match[1] ?? '';
    if (key === REVISION_KEY) {
      if (revisionLine !== undefined) return { ok: false, line: no, reason: 'duplicate-key' };
      const raw = (match[2] ?? '').trim();
      if (raw === NEW_TAB) {
        revision = null;
      } else if (NON_NEGATIVE_INTEGER.test(raw) && Number.isSafeInteger(Number(raw))) {
        revision = Number(raw);
      } else {
        return { ok: false, line: no, reason: 'bad-revision' };
      }
      revisionLine = no;
      continue;
    }
    if (key === VI_REVISION_KEY) {
      if (viRevisionLine !== undefined) return { ok: false, line: no, reason: 'duplicate-key' };
      const raw = (match[2] ?? '').trim();
      if (!NON_NEGATIVE_INTEGER.test(raw) || !Number.isSafeInteger(Number(raw))) {
        return { ok: false, line: no, reason: 'bad-revision' };
      }
      viRevision = Number(raw);
      viRevisionLine = no;
      continue;
    }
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
      ...(revisionLine === undefined ? {} : { revision, revisionLine }),
      ...(viRevision === undefined ? {} : { viRevision }),
      ...(viRevisionLine === undefined ? {} : { viRevisionLine }),
    },
  };
}

function writeValue(value: string): string {
  const plain = value === value.trim() && !value.startsWith(QUOTE) && !/[\r\n]/.test(value);
  return plain ? value : JSON.stringify(value);
}

/** The text of a draft file: what `show` prints and `parseDraftFile` reads back. */
export function formatDraftFile(
  draft: DraftFields & { markdown: string; revision?: number | null; viRevision?: number },
): string {
  const head = [
    FENCE,
    ...FRONT_MATTER_KEYS.map(
      (key) => `${key}:${draft[key] === '' ? '' : ` ${writeValue(draft[key])}`}`,
    ),
    ...(draft.revision === undefined
      ? []
      : [`${REVISION_KEY}: ${draft.revision === null ? NEW_TAB : draft.revision}`]),
    ...(draft.viRevision === undefined ? [] : [`${VI_REVISION_KEY}: ${draft.viRevision}`]),
    FENCE,
  ];
  const body =
    draft.markdown === '' || draft.markdown.endsWith('\n') ? draft.markdown : `${draft.markdown}\n`;
  return `${head.join('\n')}\n${body}`;
}
