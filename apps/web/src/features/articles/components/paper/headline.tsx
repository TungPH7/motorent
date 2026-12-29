import type { CSSProperties, ReactNode } from 'react';
import { heavyTextEm, widestWord } from '~/lib/format/text-fit';
import { headlineLength } from './headline-length';
import styles from './paper-type.module.css';

/** Chinese and Japanese break a line between any two letters: no word of theirs is too wide. */
const BREAKS_ANYWHERE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;

export interface HeadlineProps {
  as: 'h2' | 'h3';
  title: string;
  className?: string | undefined;
  /** What stands in the heading when it is more than the plain title. */
  children?: ReactNode;
}

/**
 * A guide's headline. Its size and the width of its column (`--paper-size`, `--paper-column`) come
 * from the place it stands in; a long title is set smaller there, and so is one with a word wider
 * than the column: nothing is ever cut.
 */
export function Headline({ as: Tag, title, className, children = title }: HeadlineProps) {
  return (
    <Tag
      className={`${styles.headline} ${className ?? ''}`}
      data-length={headlineLength(title)}
      style={
        BREAKS_ANYWHERE.test(title)
          ? undefined
          : ({ '--paper-word-em': heavyTextEm(widestWord(title)).toFixed(2) } as CSSProperties)
      }
    >
      {children}
    </Tag>
  );
}
