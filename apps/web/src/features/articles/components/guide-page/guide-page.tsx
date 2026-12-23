import type { PublicArticle } from '@motorent/contracts/public-articles';
import { SHOP_TIME_ZONE } from '@motorent/contracts/shop-time';
import { useFormatter, useTranslations } from 'next-intl';
import type { Locale } from '~/config/i18n';
import type { ChatSite } from '~/lib/chat/chat-buttons';
import type { ArticlePhoto } from '~/lib/photos/article-photos';
import page from '~/styles/page.module.css';
import { ArticleBody } from '../article-body/article-body';
import styles from './guide-page.module.css';

export interface GuidePageProps {
  article: PublicArticle;
  /** The article's photos as the site serves them (lib/photos/article-photos). */
  photos: Record<string, ArticlePhoto>;
  locale: Locale;
  /** The shop's chat apps, for the chat buttons block of the body. */
  chatSite?: ChatSite | null;
}

/** One guide: its title, when it was last published, and its body. */
export function GuidePage({ article, photos, locale, chatSite = null }: GuidePageProps) {
  const t = useTranslations('guides');
  const format = useFormatter();
  const published = new Date(article.publishedAt);
  return (
    <main id="main" className={`${page.container} ${page.main} ${page.stack}`}>
      <div className={styles.head}>
        <h1 className={page.title}>{article.title}</h1>
        <p className={styles.updated}>
          <time dateTime={article.publishedAt}>
            {t('updatedOn', {
              date: format.dateTime(published, { dateStyle: 'long', timeZone: SHOP_TIME_ZONE }),
            })}
          </time>
        </p>
      </div>
      <ArticleBody
        body={article.body}
        photos={photos}
        shopValues={article.shopValues}
        locale={locale}
        chatSite={chatSite}
      />
    </main>
  );
}
