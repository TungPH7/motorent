/** Characters a backslash may escape. */
export const ESCAPABLE = /[!-/:-@[-`{-~]/;

export const IMAGE_PREFIX = '<!-- image:';
export const IMAGE_SUFFIX = '-->';
export const IMAGE_FIELD_SEPARATOR = '|';
export const IMAGE_FIELD_MAX = 3;

export const CALLOUT_TONES = { INFO: 'info', WARNING: 'warning' } as const;

export const DIRECTIVE_PREFIX = '::';
export const VIDEO_DIRECTIVE = '::video';
export const MAP_DIRECTIVE = '::map';
export const CHAT_DIRECTIVE = '::chat';

export const HEADING_MARKER = '#';
export const HEADING_LEVELS = [2, 3] as const;
export const BULLET_MARKER = '-';
export const LIST_INDENT = '  ';
export const QUOTE_MARKER = '>';
export const SHOP_VALUE_OPEN = '{{';
export const SHOP_VALUE_CLOSE = '}}';
export const SHOP_VALUE_MODEL_SEPARATOR = ':';
export const BOLD_MARKER = '**';
export const ITALIC_MARKER = '*';
export const HARD_BREAK_MARKER = '\\';

/** Placeholder the line joiner leaves where a line ended with a backslash. */
export const BREAK_CHAR = '\n';
