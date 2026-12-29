import type { PublicArticle } from '@motorent/contracts/public-articles';
import type { ReactNode } from 'react';
import { ROUTES } from '~/config/routes';
import type { Locale } from '~/config/i18n';
import { previewPath } from '~/lib/articles/preview-path';
import type { ChatSite } from '~/lib/chat/chat-buttons';
import type { ArticlePhoto } from '~/lib/photos/article-photos';
import page from '~/styles/page.module.css';
import { ArticleBody } from '../article-body/article-body';
import { PreviewBanner } from '../preview-banner/preview-banner';
import styles from './site-article-page.module.css';

export interface SiteArticlePageProps {
  article: PublicArticle;
  /** The article's photos as the site serves them (lib/photos/article-photos). */
  photos: Record<string, ArticlePhoto>;
  locale: Locale;
  /** The shop's chat apps, for the chat buttons block of the body. */
  chatSite?: ChatSite | null;
  /** A short note between the title and the body. */
  note?: ReactNode;
  /** Shown after the body. */
  children?: ReactNode;
}

/** A site page written in the CMS: its title as the one H1, a note, its body, then more. */
export function SiteArticlePage({
  article,
  photos,
  locale,
  chatSite = null,
  note,
  children,
}: SiteArticlePageProps) {
  return (
    <>
      {article.preview && (
        <PreviewBanner path={`/${locale}${previewPath(article) ?? ROUTES.home}`} />
      )}
      <main id="main" className={`${page.container} ${page.main} ${page.stack}`}>
        <div className={styles.head}>
          <h1 className={page.title}>{article.title}</h1>
          {note && <div className={styles.note}>{note}</div>}
        </div>
        <ArticleBody
          body={article.body}
          photos={photos}
          shopValues={article.shopValues}
          locale={locale}
          chatSite={chatSite}
        />
        {children}
      </main>
    </>
  );
}
