// The paper's shared parts in one order on its three pages, this page's own styles after them: the
// build then cuts one stylesheet they share and one for each (scripts/check-stylesheets.mjs).
import { PaperSheet } from '../paper/paper-sheet';
import { Trail } from '../paper/trail';
import { BikeColumnAd } from '../bike-ad/bike-column-ad';
import { RelatedGuides } from '../related-guides/related-guides';
import { ArticleContents } from '../article-contents/article-contents';
import { GuideBody } from '../guide-body/guide-body';
import { GuideHead } from './guide-head';
import { topicTiles } from '../paper/paper-tiles';
import paper from '../paper/paper-tokens.module.css';
import styles from './guide-page.module.css';
import tokens from './guide-tokens.module.css';
import { useGuidePage, type GuidePageProps } from './use-guide-page';

export type { GuidePageProps };

/**
 * A guide as a page of the newspaper (approved drawings PaperArticle and PaperPlain): its headline
 * and cover, its contents list and the shop's advertisement beside the text, and what to read next.
 */
export function GuidePage(props: GuidePageProps) {
  const { article, photos, locale, trail, related, models, boxes, site } = props;
  const { head, cover, body, sections, trailLabel, contentsTitle } = useGuidePage(props);
  const { topic } = article;
  return (
    <PaperSheet tiles={topicTiles(topic)}>
      <div className={`${paper.palette} ${tokens.tokens}`} data-topic={topic ?? undefined}>
        <Trail label={trailLabel} items={trail} />
        <article>
          <GuideHead head={head} cover={cover} />
          <div className={styles.columns}>
            <ArticleContents
              title={contentsTitle}
              items={sections.map(({ id, text }) => ({ id, text }))}
            />
            <GuideBody
              body={body}
              headings={sections}
              photos={photos}
              shopValues={article.shopValues}
              locale={locale}
              chatSite={site}
            />
            <BikeColumnAd models={models} delivery={site.delivery} boxes={boxes} />
          </div>
        </article>
        <RelatedGuides topic={topic} guides={related} locale={locale} />
      </div>
    </PaperSheet>
  );
}
