import type { CSSProperties, ReactNode } from 'react';
import { heavyTextEm, widestWord } from '~/lib/format/text-fit';
import { headlineLength } from './headline-length';
import { Steady } from './steady';
import styles from './paper-type.module.css';

/** Chinese and Japanese break a line between any two letters: no word of theirs is too wide. */
const BREAKS_ANYWHERE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;

export interface HeadlineProps {
  as: 'h1' | 'h2' | 'h3';
  title: string;
  /** What a contents list links to. */
  id?: string | undefined;
  /** The share of its drawn size, where the place has a rule of its own for long titles. */
  fit?: number | undefined;
  className?: string | undefined;
  /** What stands in the heading when it is more than the plain title. */
  children?: ReactNode;
}

/**
 * A guide's headline. Its size and the width of its column (`--paper-size`, `--paper-column`) come
 * from the place it stands in; a long title is set smaller there, and so is one with a word wider
 * than the column: nothing is ever cut.
 */
export function Headline({ as: Tag, title, id, fit, className, children }: HeadlineProps) {
  return (
    <Tag
      id={id}
      className={`${styles.headline} ${className ?? ''}`}
      data-length={headlineLength(title)}
      style={
        {
          '--paper-fit': fit,
          '--paper-word-em': BREAKS_ANYWHERE.test(title)
            ? undefined
            : heavyTextEm(widestWord(title)).toFixed(2),
        } as CSSProperties
      }
    >
      <Steady words={title}>{children}</Steady>
    </Tag>
  );
}
