import { sessionUserSchema } from '@motorent/contracts/auth';
import {
  articleListItemSchema,
  articleLocaleSchema,
  articleSchema,
  BACK_TRANSLATION_MAX,
  isBackTranslatedLocale,
  type Article,
  type ArticleTarget,
  type SaveTranslationRequest,
} from '@motorent/contracts/articles';
import { ERROR_CODES } from '@motorent/contracts/errors';
import type { SiteLocale } from '@motorent/contracts/locales';
import { shopValueChoiceSchema, shopValueId } from '@motorent/contracts/shop-values';
import { ApiError, type ApiClient, type ResponseSchema } from './api-client.js';
import { bodyToMarkdown } from './body-to-markdown.js';
import {
  formatDraftFile,
  parseDraftFile,
  type Draft,
  type FrontMatterProblem,
} from './front-matter.js';
import type { MarkdownProblem } from './markdown-problem.js';
import { SHOP_VALUE_CLOSE, SHOP_VALUE_OPEN } from './markdown-syntax.js';
import { markdownToBody } from './markdown-to-body.js';

/** What a command prints: `out` to stdout, `note` (if any) to stderr. */
export interface CommandResult {
  out: string;
  note?: string;
}

/** A failure the user can fix; the CLI prints `message` and exits with `exitCode`. */
export class CommandError extends Error {
  constructor(
    message: string,
    readonly exitCode: number = 1,
  ) {
    super(message);
  }
}

/** The message of a save that lost a race with another editor (kept in Vietnamese on purpose). */
export const ARTICLE_CHANGED_MESSAGE =
  'Bài đã bị sửa từ lúc bạn đọc; chạy `show` lấy bản mới rồi sửa lại';

/** Printed to stderr by `show`: what the Markdown round trip changes without changing the page. */
export const SHOW_NOTE =
  'Note: the Markdown is normalized and a save stores it so: whitespace at the ends of text is ' +
  'dropped, empty paragraphs are left out, a numbered list that starts at 1 has no start, ' +
  'neighbouring text with the same marks is joined, and two paragraphs in a row inside a list ' +
  'item become one paragraph with a line break.';

const FRONT_MATTER_MESSAGES: Record<FrontMatterProblem, string> = {
  'missing-open': 'the file must start with a line of three dashes (---)',
  'missing-close': 'the front matter has no closing line of three dashes (---)',
  'bad-line':
    'expected `title:`, `slug:`, `description:`, `revision:` or `viRevision:` followed by a value',
  'unknown-key':
    'unknown field (only title, slug, description, revision and viRevision are allowed)',
  'duplicate-key': 'this field is written twice',
  'missing-key': 'the front matter needs title, slug and description (slug may be empty)',
  'bad-value': 'a value in double quotes must be valid JSON text',
  'bad-revision':
    'revision must be a whole number, or new; viRevision must be a whole number (keep both lines as show wrote them)',
};

const MARKDOWN_MESSAGES: Record<MarkdownProblem, string> = {
  'unsupported-image': 'images are written as <!-- image: photoId | alt | caption -->',
  'unsupported-table': 'tables are not supported',
  'unsupported-html': 'HTML is not supported',
  'unsupported-heading': 'only ## and ### headings are supported',
  'unsupported-code': 'code blocks are not supported',
  'unsupported-rule': 'horizontal rules are not supported',
  'unsupported-directive': 'unknown ::directive',
  'unsupported-blockquote': 'a quote must be a callout: > [!INFO] or > [!WARNING]',
  'unsupported-in-callout': 'this block cannot sit inside a callout',
  'unclosed-callout': 'a callout needs at least one line after its header',
  'list-too-deep': 'lists go three levels deep at most',
  'bad-list-indent':
    'indent nested list items by two spaces per level (no tabs), and do not indent text after a list',
  'unknown-shop-value': 'unknown {{shop value}}; run `values` to list them',
  'bad-video-link': '::video[title](YouTube link) needs a YouTube link',
  'bad-map': '::map[label](lat,lng,zoom) needs valid numbers',
  'bad-link': 'a link needs a valid address: [text](https://...)',
  'bad-emphasis': 'bold or italic is left open',
  'bad-image': 'an image comment needs <!-- image: photoId | alt | caption -->',
  'invalid-body': 'this block is not valid for an article (too long or empty)',
};

const GUIDE_TARGET: ArticleTarget = { kind: 'GUIDE' };

function localeOf(word: string): SiteLocale {
  const parsed = articleLocaleSchema.safeParse(word);
  if (!parsed.success) throw new CommandError(`Unknown language "${word}"`, 2);
  return parsed.data;
}

interface ReadDraft {
  draft: Draft;
  body: SaveTranslationRequest['body'];
}

/** Reads a draft file; any problem is reported with its line number in the whole file. */
function readDraft(file: string, locale: SiteLocale): ReadDraft {
  const front = parseDraftFile(file);
  if (!front.ok) {
    throw new CommandError(
      `Draft file, line ${front.line}: ${FRONT_MATTER_MESSAGES[front.reason]}`,
    );
  }
  if (locale === 'vi' && front.draft.viRevisionLine !== undefined) {
    throw new CommandError(
      `Draft file, line ${front.draft.viRevisionLine}: the Vietnamese tab has no viRevision field`,
    );
  }
  const body = markdownToBody(front.draft.markdown);
  if (!body.ok) {
    const line = body.line + front.draft.markdownStartLine - 1;
    throw new CommandError(`Draft file, line ${line}: ${MARKDOWN_MESSAGES[body.reason]}`);
  }
  return { draft: front.draft, body: body.body };
}

function checkBack(locale: SiteLocale, backFile: string | undefined): void {
  if (backFile !== undefined && !isBackTranslatedLocale(locale)) {
    throw new CommandError(`--back is only for ko, zh, ja and fr, not ${locale}`, 2);
  }
}

function listOf<T>(schema: ResponseSchema<T>): ResponseSchema<T[]> {
  return {
    safeParse: (value) => {
      const items = (value as { data?: unknown } | null)?.data;
      if (!Array.isArray(items)) return { success: false };
      const data: T[] = [];
      for (const item of items) {
        const parsed = schema.safeParse(item);
        if (!parsed.success) return { success: false };
        data.push(parsed.data);
      }
      return { success: true, data };
    },
  };
}

function targetLabel(target: ArticleTarget, modelName: string | null): string {
  if (target.kind === 'PAGE') return `PAGE:${target.page}`;
  if (target.kind === 'MODEL') return `MODEL:${modelName ?? target.modelId}`;
  return 'GUIDE';
}

export async function whoami(client: ApiClient): Promise<CommandResult> {
  const user = await client.get('/auth/me', sessionUserSchema);
  return { out: `${user.displayName} (${user.username}) - ${user.role}` };
}

export async function list(client: ApiClient): Promise<CommandResult> {
  const items = await client.get('/articles', listOf(articleListItemSchema));
  const lines = items.map((item) => {
    const tabs = item.tabs
      .map((tab) => `${tab.locale}=${tab.status}${tab.stale ? '(stale)' : ''}`)
      .join(' ');
    return [item.id, targetLabel(item.target, item.modelName), item.title, tabs].join('\t');
  });
  return { out: lines.join('\n') };
}

/** `show` records the Vietnamese revision a translation is made from; the Vietnamese tab has none. */
function viRevisionOf(locale: SiteLocale, article: Article): { viRevision?: number } {
  return locale === 'vi' ? {} : { viRevision: article.viRevision };
}

/** `show` records the revision of the tab as read (`null`: not saved yet), so `save` can tell it moved. */
function revisionOf(article: Article, locale: SiteLocale): { revision: number | null } {
  const tab = article.translations.find((candidate) => candidate.locale === locale);
  return { revision: tab?.revision ?? null };
}

export async function show(
  client: ApiClient,
  input: { id: string; locale: string },
): Promise<CommandResult> {
  const locale = localeOf(input.locale);
  const article = await client.get(`/articles/${encodeURIComponent(input.id)}`, articleSchema);
  const tab = article.translations.find((candidate) => candidate.locale === locale);
  if (tab === undefined) {
    return {
      out: formatDraftFile({
        title: '',
        slug: '',
        description: '',
        markdown: '',
        ...revisionOf(article, locale),
        ...viRevisionOf(locale, article),
      }),
    };
  }
  if (tab.body === null) {
    throw new CommandError(`The stored body of ${locale} cannot be read; write it again with save`);
  }
  return {
    out: formatDraftFile({
      title: tab.title,
      slug: tab.slug,
      description: tab.description,
      markdown: bodyToMarkdown(tab.body),
      ...revisionOf(article, locale),
      ...viRevisionOf(locale, article),
    }),
    note: SHOW_NOTE,
  };
}

function describeValue(value: ReturnType<typeof shopValueChoiceSchema.parse>['value']): string {
  if (value.type === 'VND') return `${value.amount} VND`;
  if (value.type === 'DISTANCE') return `${value.meters} m`;
  return value.hours
    .map((day) => `${day.day} ${day.closed ? 'closed' : `${day.opensAt}-${day.closesAt}`}`)
    .join(', ');
}

export async function values(client: ApiClient): Promise<CommandResult> {
  const choices = await client.get('/articles/shop-values', listOf(shopValueChoiceSchema));
  const lines = choices.map((choice) =>
    [
      `${SHOP_VALUE_OPEN}${shopValueId(choice.ref)}${SHOP_VALUE_CLOSE}`,
      describeValue(choice.value),
      choice.modelName ?? '',
    ].join('\t'),
  );
  return { out: lines.join('\n') };
}

export async function createGuide(
  client: ApiClient,
  input: { locale: string; file: string },
): Promise<CommandResult> {
  const locale = localeOf(input.locale);
  const { draft, body } = readDraft(input.file, locale);
  const created = await client.send(
    'POST',
    '/articles',
    {
      target: GUIDE_TARGET,
      locale,
      draft: { title: draft.title, slug: draft.slug, description: draft.description, body },
    },
    articleSchema,
  );
  return { out: created.id };
}

/** Drops a byte order mark and turns CRLF into LF; refuses a text the api would refuse. */
function cleanBackTranslation(text: string): string {
  const clean = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  if (clean.length > BACK_TRANSLATION_MAX) {
    throw new CommandError(
      `The back translation is ${clean.length} characters; the limit is ${BACK_TRANSLATION_MAX}`,
    );
  }
  return clean;
}

/** Printed when a file has no revision line: the save then cannot tell that the tab was edited. */
export const NO_REVISION_NOTE =
  'Warning: the file has no revision line, so the current revision was used. ' +
  'If someone edited this tab since you read it, this save overwrites their edit.';

/** Printed when a file does not say which Vietnamese revision it was written from. */
export const NO_VI_REVISION_NOTE =
  'Warning: the file has no viRevision line, so the current Vietnamese revision was used. ' +
  'If the Vietnamese text changed since you read it, the label "Vietnamese changed" may be lost.';

export async function save(
  client: ApiClient,
  input: { id: string; locale: string; file: string; backFile?: string },
): Promise<CommandResult> {
  const locale = localeOf(input.locale);
  checkBack(locale, input.backFile);
  const { draft, body } = readDraft(input.file, locale);
  const back = input.backFile === undefined ? undefined : cleanBackTranslation(input.backFile);

  const path = `/articles/${encodeURIComponent(input.id)}`;
  const current: Article = await client.get(path, articleSchema);
  const tab = current.translations.find((candidate) => candidate.locale === locale);
  const request: SaveTranslationRequest = {
    // The revision `show` printed, so an edit made since then makes the api answer 409.
    baseRevision: draft.revision === undefined ? (tab?.revision ?? null) : draft.revision,
    // As A2 does: the Vietnamese tab sends none, the others the Vietnamese revision just read.
    ...(locale === 'vi' ? {} : { seenViRevision: draft.viRevision ?? current.viRevision }),
    title: draft.title,
    slug: draft.slug,
    description: draft.description,
    body,
    ...(back === undefined ? {} : { backTranslation: back }),
  };
  const notes = [
    ...(draft.revision === undefined ? [NO_REVISION_NOTE] : []),
    ...(locale !== 'vi' && draft.viRevision === undefined ? [NO_VI_REVISION_NOTE] : []),
  ];
  try {
    const saved = await client.send(
      'PUT',
      `${path}/translations/${locale}`,
      request,
      articleSchema,
    );
    const revision = saved.translations.find((candidate) => candidate.locale === locale)?.revision;
    return {
      out: `Saved ${saved.id} ${locale}${revision === undefined ? '' : ` (revision ${revision})`}`,
      ...(notes.length === 0 ? {} : { note: notes.join('\n') }),
    };
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.status === 409 &&
      error.code === ERROR_CODES.ARTICLE_CHANGED
    ) {
      throw new CommandError(ARTICLE_CHANGED_MESSAGE);
    }
    throw error;
  }
}
