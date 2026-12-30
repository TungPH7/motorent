import type { ArticleBlock, ArticleInline } from '@motorent/contracts/article-body';
import { useTranslations } from 'next-intl';
import { hasVisibleInline } from '~/lib/articles/visible-inline';
import { ArticleBody, type ArticleBodyProps, type BodyPen } from '../article-body/article-body';
import { Headline } from '../paper/headline';
import { HEADLINE_PLACES } from '../paper/headline-places';
import { Steady } from '../paper/steady';
import { isWayOn } from '~/lib/articles/is-way-on';
import styles from './faq-answer.module.css';

export interface FaqAnswerProps extends Pick<
  ArticleBodyProps,
  'photos' | 'shopValues' | 'locale' | 'chatSite'
> {
  content: ArticleBlock[];
  /** The words before the questions or under a group's title, where no answer stands. */
  isIntro?: boolean;
  /** The first answer: like an introduction it may be on the first screen, so its room is held. */
  isFirst?: boolean;
}

/** A paragraph's words alone, a line of its own where the writer broke it. */
const plainLines = (content: readonly ArticleInline[], pen: BodyPen) =>
  content.map((node) => (node.type === 'hardBreak' ? '\n' : pen.words([node]))).join('');

/** An answer, or an introduction, in the newspaper's type. */
export function FaqAnswer({ content, isIntro = false, isFirst = false, ...props }: FaqAnswerProps) {
  const t = useTranslations('guides');
  if (content.length === 0) return null;

  function drawBlock(block: ArticleBlock, pen: BodyPen) {
    switch (block.type) {
      case 'paragraph':
        if (isWayOn(block)) {
          return (
            <p className={styles.way} data-way="">
              {pen.inline(block.content ?? [])}
            </p>
          );
        }
        return (isIntro || isFirst) && block.content?.length ? (
          <p>
            <Steady words={plainLines(block.content, pen)}>{pen.inline(block.content)}</Steady>
          </p>
        ) : undefined;
      // Only an introduction holds one: in the questions a heading is a question.
      case 'heading': {
        const words = block.content ?? [];
        return hasVisibleInline(words) ? (
          <Headline
            as="h2"
            title={pen.words(words)}
            place={HEADLINE_PLACES.groupIntro}
            className={styles.heading}
          >
            {pen.inline(words)}
          </Headline>
        ) : null;
      }
      case 'callout':
        return (
          <aside
            role="note"
            aria-label={t(`tone.${block.attrs.tone}`)}
            data-tone={block.attrs.tone}
            className={styles.note}
          >
            {pen.blocks(block.content)}
          </aside>
        );
      default:
        return undefined;
    }
  }

  return (
    <ArticleBody
      {...props}
      body={{ type: 'doc', content }}
      className={`${styles.words} ${isIntro ? styles.intro : styles.answer}`}
      drawBlock={drawBlock}
      // The page's first photo is on a stamp, and most answers stand far down or folded.
      prioritizeFirstImage={false}
    />
  );
}
