import type {
  ArticleBlock,
  ArticleBody,
  ArticleInline,
  ArticleListItemNode,
} from './article-body.js';

/** Reading speed of text written with spaces between its words (Korean among them). */
const WORDS_PER_MINUTE = 200;
/** Reading speed of Han and kana text, which has no spaces. */
const CHARACTERS_PER_MINUTE = 500;

/** Han, hiragana, katakana and the kana long vowel mark; CJK punctuation is not among them. */
const HAN_OR_KANA = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー]/gu;
const LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;
/** Stands for a number taken from A2, which reads as one word. */
const SHOP_VALUE_WORD = '0';

/**
 * The words a reader sees in a node. Inline pieces join as they are, so a mark in the middle of a
 * word does not split it; blocks are set apart by a space.
 */
function textOf(node: ArticleBlock | ArticleListItemNode | ArticleInline): string {
  switch (node.type) {
    case 'text':
      return node.text;
    case 'hardBreak':
      return ' ';
    case 'shopValue':
      return SHOP_VALUE_WORD;
    case 'paragraph':
    case 'heading':
      return (node.content ?? []).map(textOf).join('');
    case 'bulletList':
    case 'orderedList':
    case 'listItem':
    case 'callout':
      return node.content.map(textOf).join(' ');
    case 'image':
      return node.attrs.caption;
    case 'video':
    case 'map':
    case 'chatButtons':
      return '';
  }
}

/** Whole minutes to read a body, at least one. */
export function readingMinutes(body: ArticleBody): number {
  const text = body.content.map(textOf).join(' ');
  const characters = text.match(HAN_OR_KANA)?.length ?? 0;
  const words = text
    .replace(HAN_OR_KANA, ' ')
    .split(/\s+/)
    .filter((word) => LETTER_OR_DIGIT.test(word)).length;
  // Over the common denominator, so a whole number of minutes is not rounded up by a fraction.
  const minutes = Math.ceil(
    (words * CHARACTERS_PER_MINUTE + characters * WORDS_PER_MINUTE) /
      (WORDS_PER_MINUTE * CHARACTERS_PER_MINUTE),
  );
  return Math.max(1, minutes);
}
