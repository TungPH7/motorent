import { z } from 'zod';
import { MAP_MAX_ZOOM, MAP_MIN_ZOOM, geoPointSchema } from './geo.js';
import { entityIdSchema } from './ids.js';
import { shopValueId, shopValueRefSchema, type ShopValueRef } from './shop-values.js';

/** The body as JSON text may not exceed this many characters. */
export const ARTICLE_BODY_MAX_CHARS = 300_000;
export const ARTICLE_IMAGE_ALT_MAX = 200;
export const ARTICLE_IMAGE_CAPTION_MAX = 300;
export const ARTICLE_VIDEO_TITLE_MAX = 200;
export const ARTICLE_MAP_LABEL_MAX = 120;
export const ARTICLE_LINK_MAX = 2000;
/** The id of a YouTube video: 11 characters of letters, digits, dash and underscore. */
export const YOUTUBE_VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
/** Lists inside lists (and inside a callout) go this deep and no deeper. */
export const ARTICLE_LIST_MAX_DEPTH = 3;

/** https, http, mailto, tel, or a path on this site (not `//host`). */
const LINK_PATTERN = /^(?:https?:\/\/|mailto:|tel:|\/(?![/\\]))/i;
/** Browsers drop tabs and newlines inside a URL, so none may hide a second slash. */
function hasControlChar(text: string): boolean {
  return [...text].some((char) => {
    const code = char.charCodeAt(0);
    return code <= 0x1f || code === 0x7f;
  });
}

export const linkHrefSchema = z
  .string()
  .max(ARTICLE_LINK_MAX)
  .refine((href) => LINK_PATTERN.test(href) && !hasControlChar(href), {
    params: { key: 'articleLink' },
  });

/** Unknown keys (TipTap's `target`, `rel`, `class`) are stripped, not refused. */
const markSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('bold') }),
  z.object({ type: z.literal('italic') }),
  z.object({ type: z.literal('link'), attrs: z.object({ href: linkHrefSchema }) }),
]);
export type ArticleMark = z.infer<typeof markSchema>;

const textSchema = z.object({
  type: z.literal('text'),
  text: z.string().min(1),
  marks: z.array(markSchema).optional(),
});
/** TipTap may send `marks` with a line break; they are dropped. */
const hardBreakSchema = z.object({ type: z.literal('hardBreak') });
const shopValueNodeSchema = z.object({ type: z.literal('shopValue'), attrs: shopValueRefSchema });

const inlineSchema = z.discriminatedUnion('type', [
  textSchema,
  hardBreakSchema,
  shopValueNodeSchema,
]);
export type ArticleInline = z.infer<typeof inlineSchema>;

const paragraphSchema = z.object({
  type: z.literal('paragraph'),
  content: z.array(inlineSchema).optional(),
});
export type ArticleParagraph = z.infer<typeof paragraphSchema>;

export type ArticleListItemNode = {
  type: 'listItem';
  content: (ArticleParagraph | ArticleList)[];
};
export type ArticleList = {
  type: 'bulletList' | 'orderedList';
  attrs?: { start?: number } | undefined;
  content: ArticleListItemNode[];
};

const listItemSchema: z.ZodType<ArticleListItemNode> = z.lazy(() =>
  z.object({
    type: z.literal('listItem'),
    content: z.array(z.union([paragraphSchema, bulletListSchema, orderedListSchema])),
  }),
);
const bulletListSchema: z.ZodType<ArticleList> = z.lazy(() =>
  z.object({
    type: z.literal('bulletList'),
    attrs: z.object({ start: z.number().int().optional() }).optional(),
    content: z.array(listItemSchema).min(1),
  }),
);
const orderedListSchema: z.ZodType<ArticleList> = z.lazy(() =>
  z.object({
    type: z.literal('orderedList'),
    attrs: z.object({ start: z.number().int().optional() }).optional(),
    content: z.array(listItemSchema).min(1),
  }),
);

const headingSchema = z.object({
  type: z.literal('heading'),
  attrs: z.object({ level: z.union([z.literal(2), z.literal(3)]) }),
  content: z.array(inlineSchema).optional(),
});

/** A draft may keep an image without its alt for now; publishing asks for it (`publishProblems`). */
const imageSchema = z.object({
  type: z.literal('image'),
  attrs: z.object({
    photoId: entityIdSchema,
    alt: z.string().max(ARTICLE_IMAGE_ALT_MAX),
    caption: z.string().max(ARTICLE_IMAGE_CAPTION_MAX),
  }),
});

const calloutSchema = z.object({
  type: z.literal('callout'),
  attrs: z.object({ tone: z.enum(['info', 'warning']) }),
  content: z
    .array(z.union([paragraphSchema, bulletListSchema, orderedListSchema, imageSchema]))
    .min(1),
});

/** A draft may keep a video without its title for now; publishing asks for it (`publishProblems`). */
const videoSchema = z.object({
  type: z.literal('video'),
  attrs: z.object({
    provider: z.literal('youtube'),
    videoId: z.string().regex(YOUTUBE_VIDEO_ID_PATTERN),
    title: z.string().max(ARTICLE_VIDEO_TITLE_MAX),
  }),
});
export type ArticleVideo = z.infer<typeof videoSchema>;

/** A draft may keep a map without its label for now; publishing asks for it (`publishProblems`). */
const mapSchema = z.object({
  type: z.literal('map'),
  attrs: z.object({
    ...geoPointSchema.shape,
    zoom: z.int().min(MAP_MIN_ZOOM).max(MAP_MAX_ZOOM),
    label: z.string().max(ARTICLE_MAP_LABEL_MAX),
  }),
});
export type ArticleMap = z.infer<typeof mapSchema>;

/** The chat buttons of the shop; the web draws them, so the block carries nothing. */
const chatButtonsSchema = z.object({ type: z.literal('chatButtons') });
export type ArticleChatButtons = z.infer<typeof chatButtonsSchema>;

const blockSchema = z.union([
  paragraphSchema,
  headingSchema,
  bulletListSchema,
  orderedListSchema,
  calloutSchema,
  imageSchema,
  videoSchema,
  mapSchema,
  chatButtonsSchema,
]);
export type ArticleBlock = z.infer<typeof blockSchema>;

type BodyNode = ArticleBlock | ArticleListItemNode | ArticleInline;

function childrenOf(node: BodyNode): readonly BodyNode[] {
  return 'content' in node && node.content !== undefined ? node.content : [];
}

function visit(nodes: readonly BodyNode[], callback: (node: BodyNode) => void): void {
  for (const node of nodes) {
    callback(node);
    visit(childrenOf(node), callback);
  }
}

/** What listDepth reads of a node: its type and children (a body, or the editor's own JSON). */
export interface ListDepthNode {
  type: string;
  content?: readonly ListDepthNode[] | undefined;
}

/** The deepest run of lists inside lists below these nodes (`depth` is the depth they sit at). */
export function listDepth(nodes: readonly ListDepthNode[], depth = 0): number {
  let deepest = depth;
  for (const node of nodes) {
    const isList = node.type === 'bulletList' || node.type === 'orderedList';
    deepest = Math.max(deepest, listDepth(node.content ?? [], isList ? depth + 1 : depth));
  }
  return deepest;
}

/**
 * Only add to this schema; stored drafts and versions must keep parsing. Each release adds a body
 * under testing/; never edit or delete one.
 */
export const articleBodySchema = z
  .object({ type: z.literal('doc'), content: z.array(blockSchema) })
  .superRefine((body, ctx) => {
    if (listDepth(body.content) > ARTICLE_LIST_MAX_DEPTH) {
      ctx.addIssue({ code: 'custom', path: ['content'], params: { key: 'articleListDepth' } });
    }
    if (JSON.stringify(body).length > ARTICLE_BODY_MAX_CHARS) {
      ctx.addIssue({ code: 'custom', params: { key: 'articleBodyTooLong' } });
    }
  });
export type ArticleBody = z.infer<typeof articleBodySchema>;

export const EMPTY_ARTICLE_BODY: ArticleBody = { type: 'doc', content: [{ type: 'paragraph' }] };

/**
 * True when the body has some text, an image, a video, a map or a number: spaces and empty
 * paragraphs do not count.
 */
export function bodyHasContent(body: ArticleBody): boolean {
  let found = false;
  visit(body.content, (node) => {
    if (
      node.type === 'image' ||
      node.type === 'video' ||
      node.type === 'map' ||
      node.type === 'shopValue'
    ) {
      found = true;
    }
    if (node.type === 'text' && node.text.trim() !== '') found = true;
  });
  return found;
}

/**
 * True when the body has a level 2 heading at the top with some text (or a number): a question of
 * the FAQ page. A heading of spaces asks nothing.
 */
export function bodyHasQuestion(body: ArticleBody): boolean {
  return body.content.some(
    (block) =>
      block.type === 'heading' &&
      block.attrs.level === 2 &&
      (block.content ?? []).some(
        (node) => node.type === 'shopValue' || (node.type === 'text' && node.text.trim() !== ''),
      ),
  );
}

/** The photos the body shows, once each, in reading order. */
export function bodyPhotoIds(body: ArticleBody): string[] {
  const ids = new Set<string>();
  visit(body.content, (node) => {
    if (node.type === 'image') ids.add(node.attrs.photoId);
  });
  return [...ids];
}

/** The numbers the body takes from A2, once each, in reading order. */
export function bodyShopValueRefs(body: ArticleBody): ShopValueRef[] {
  const seen = new Map<string, ShopValueRef>();
  visit(body.content, (node) => {
    if (node.type !== 'shopValue') return;
    const id = shopValueId(node.attrs);
    if (!seen.has(id)) seen.set(id, node.attrs);
  });
  return [...seen.values()];
}

/** True when some image has no alt text (blank or spaces only). */
export function bodyHasBlankAlt(body: ArticleBody): boolean {
  let blank = false;
  visit(body.content, (node) => {
    if (node.type === 'image' && node.attrs.alt.trim() === '') blank = true;
  });
  return blank;
}

/** True when some video has no title (blank or spaces only). */
export function bodyHasBlankVideoTitle(body: ArticleBody): boolean {
  let blank = false;
  visit(body.content, (node) => {
    if (node.type === 'video' && node.attrs.title.trim() === '') blank = true;
  });
  return blank;
}

/** True when some map has no label (blank or spaces only). */
export function bodyHasBlankMapLabel(body: ArticleBody): boolean {
  let blank = false;
  visit(body.content, (node) => {
    if (node.type === 'map' && node.attrs.label.trim() === '') blank = true;
  });
  return blank;
}
