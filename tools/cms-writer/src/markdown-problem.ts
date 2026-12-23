/** Why a Markdown file cannot become an article body. The words are fixed; the CLI translates them. */
export const MARKDOWN_PROBLEMS = [
  'unsupported-image',
  'unsupported-table',
  'unsupported-html',
  'unsupported-heading',
  'unsupported-code',
  'unsupported-rule',
  'unsupported-directive',
  'unsupported-blockquote',
  'unsupported-in-callout',
  'unclosed-callout',
  'list-too-deep',
  'bad-list-indent',
  'unknown-shop-value',
  'bad-video-link',
  'bad-map',
  'bad-link',
  'bad-emphasis',
  'bad-image',
  'invalid-body',
] as const;
export type MarkdownProblem = (typeof MARKDOWN_PROBLEMS)[number];

/** Thrown inside the parser; markdownToBody turns it into a result. */
export class MarkdownError extends Error {
  constructor(
    readonly line: number,
    readonly reason: MarkdownProblem,
  ) {
    super(`${reason} at line ${line}`);
  }
}
