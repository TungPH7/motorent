import type { PublicArticle, PublicArticleEntry } from '@motorent/contracts/public-articles';
import type { PublicSite } from '@motorent/contracts/public-site';
import type { ShopValueRef } from '@motorent/contracts/shop-values';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import type { Locale } from '~/config/i18n';
import { guideLead } from '~/lib/articles/guide-lead';
import { headings } from '~/lib/articles/headings';
import type { ChatSite } from '~/lib/chat/chat-buttons';
import { keepFrenchMarks } from '~/lib/format/french-marks';
import type { ArticlePhoto } from '~/lib/photos/article-photos';
import type { BikeAdProps } from '../bike-ad/use-bike-ad';
import { paperDate } from '../paper/guide-card';

export interface GuidePageProps extends Pick<BikeAdProps, 'models' | 'boxes'> {
  article: PublicArticle;
  /** The article's photos as the site serves them (lib/photos/article-photos). */
  photos: Record<string, ArticlePhoto>;
  locale: Locale;
  /** The pages above this one, the home page first (lib/articles/guide-seo). */
  trail: readonly { name: string; href: string }[];
  /** The shop's name as the site shows it. */
  shopName: string;
  /** The page about the shop is on the web in this language: the author's name leads to it. */
  hasAboutPage: boolean;
  /** The guides to read next. */
  related: readonly PublicArticleEntry[];
  site: ChatSite & Pick<PublicSite, 'delivery'>;
  /** Writes a number of the shop inside a heading (lib/articles/shop-value-writer). */
  writeValue: (ref: ShopValueRef) => string;
}

/** The words over a guide. */
export interface GuideHeadView {
  title: string;
  description: string;
  /** "By Name, Shop", the author's name drawn by the caller; the shop's alone without one. */
  byline: (author: (name: ReactNode) => ReactNode) => ReactNode;
  /** The byline as plain text. */
  writer: string;
  hasAboutPage: boolean;
  /** The last update, the day the structured data gives as `dateModified`. */
  updated: { dateTime: string; text: string };
  /** "3 min read"; null when not known. */
  minutes: string | null;
}

/** The words of a guide's page, its cover, and the body with its sections. */
export function useGuidePage({
  article,
  locale,
  shopName,
  hasAboutPage,
  writeValue,
}: Pick<GuidePageProps, 'article' | 'locale' | 'shopName' | 'hasAboutPage' | 'writeValue'>) {
  const t = useTranslations('guides');
  const { cover, body } = guideLead(article);
  const { authorName, publishedAt, readingMinutes } = article;
  const updated = t('updatedOn', { date: paperDate(publishedAt, locale) });
  const minutes = readingMinutes === null ? null : t('minutesToRead', { minutes: readingMinutes });
  const writer =
    authorName === ''
      ? t('byShop', { shop: shopName })
      : t.markup('byAuthor', { name: authorName, shop: shopName, author: (name) => name });
  const head: GuideHeadView = {
    title: keepFrenchMarks(article.title, locale),
    description: article.description,
    byline: (author) =>
      authorName === '' ? writer : t.rich('byAuthor', { name: authorName, shop: shopName, author }),
    writer,
    hasAboutPage,
    updated: {
      dateTime: publishedAt,
      text: updated,
    },
    minutes,
  };
  return {
    head,
    cover,
    body,
    sections: headings(body, writeValue),
    trailLabel: t('breadcrumb'),
    contentsTitle: t('contents'),
  };
}
