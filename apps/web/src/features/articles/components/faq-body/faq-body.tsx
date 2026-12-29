import type { ArticleBlock } from '@motorent/contracts/article-body';
import type { ShopValue } from '@motorent/contracts/shop-values';
import type { Locale } from '~/config/i18n';
import type { FaqItem } from '~/lib/articles/faq-sections';
import type { ChatSite } from '~/lib/chat/chat-buttons';
import type { ArticlePhoto } from '~/lib/photos/article-photos';
import { ArticleBody } from '../article-body/article-body';
import styles from './faq-body.module.css';

export interface FaqBodyProps {
  /** What comes before the first question. */
  intro: ArticleBlock[];
  items: Pick<FaqItem, 'question' | 'answer'>[];
  photos: Record<string, ArticlePhoto>;
  shopValues: Record<string, ShopValue | null>;
  locale: Locale;
  /** The shop's chat apps, for the chat buttons block of the body. */
  chatSite?: ChatSite | null;
}

/**
 * A FAQ: its intro, then each question as a <details> that opens on its answer. The question is
 * the one H2 of the <summary> (the one heading a summary may hold), so the page's outline lists them.
 */
export function FaqBody({
  intro,
  items,
  photos,
  shopValues,
  locale,
  chatSite = null,
}: FaqBodyProps) {
  const body = (content: ArticleBlock[], prioritizeFirstImage: boolean) => (
    <ArticleBody
      body={{ type: 'doc', content }}
      photos={photos}
      shopValues={shopValues}
      locale={locale}
      chatSite={chatSite}
      prioritizeFirstImage={prioritizeFirstImage}
    />
  );
  return (
    <div className={styles.faq}>
      {intro.length > 0 && body(intro, true)}
      <div className={styles.items}>
        {items.map((item, index) => (
          <details key={index} className={styles.item}>
            <summary className={styles.summary}>
              <h2 className={styles.question}>{item.question}</h2>
              <span className={styles.marker} aria-hidden="true" />
            </summary>
            {item.answer.length > 0 && (
              <div className={styles.answer}>{body(item.answer, false)}</div>
            )}
          </details>
        ))}
      </div>
    </div>
  );
}
