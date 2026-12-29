import type { FaqItem } from '~/lib/articles/faq-sections';
import { Headline } from '../paper/headline';
import { Stamp } from './stamp';
import { FaqAnswer, type FaqAnswerProps } from './faq-answer';
import styles from './faq-letter.module.css';
import { isTall } from './is-tall';
import type { LetterStamp } from './letter-stamps';
import { Postmark, type PostmarkProps } from './postmark';

export interface Letter {
  id: string;
  question: string;
  answer: FaqItem['answer'];
  /** Its place on the page: its paper, its turn and its stamp go by it. */
  place: number;
  stamp: LetterStamp | null;
}

export interface FaqLetterProps extends Omit<FaqAnswerProps, 'content'> {
  letter: Letter;
  /** One below its group's title, or the group's own level without one. */
  as: 'h2' | 'h3';
  postmark: Pick<PostmarkProps, 'place' | 'date'>;
  /** Null when every letter of the page lies open; else whether this one starts open. */
  startsOpen: boolean | null;
}

/** How many letters until the papers and the turns of the open and of the folded ones come round. */
const OPEN_ROUND = 5;
const FOLDED_ROUND = 4;

/**
 * A question as an airmail letter, its answer beside it. In a long FAQ it is a <details>: folded, it
 * is a small letter that shows its question alone, the answer still in the page.
 */
export function FaqLetter({ letter, as, postmark, startsOpen, ...answer }: FaqLetterProps) {
  const { id, question, place } = letter;
  const look = {
    id,
    className: styles.letter,
    'data-place': place % OPEN_ROUND,
    'data-fold': place % FOLDED_ROUND,
    'data-tall': isTall(letter.answer) || undefined,
  };
  const front = (
    <>
      <Headline as={as} title={question} className={styles.question} />
      <span className={styles.marks} aria-hidden="true">
        <Stamp stamp={letter.stamp} />
        <Postmark arcId={`arc-${id}`} {...postmark} />
      </span>
    </>
  );
  const back = <FaqAnswer content={letter.answer} {...answer} />;
  return startsOpen === null ? (
    <article {...look}>
      <div className={styles.envelope}>{front}</div>
      {back}
    </article>
  ) : (
    <details {...look} open={startsOpen}>
      <summary className={styles.envelope}>{front}</summary>
      {back}
    </details>
  );
}
