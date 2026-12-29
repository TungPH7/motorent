import type { PublicSite } from '@motorent/contracts/public-site';
import type { Weekday } from '@motorent/contracts/settings';
import { localeSettings, type Locale } from '~/config/i18n';
import { SHOP_COUNTRY, SHOP_LOCALITY } from '~/config/shop';
import type { ArticlePhoto } from '~/lib/photos/article-photos';
import { localizedUrl } from './urls';

/** schema.org's day names. */
const DAY_NAMES: Record<Weekday, string> = {
  MON: 'Monday',
  TUE: 'Tuesday',
  WED: 'Wednesday',
  THU: 'Thursday',
  FRI: 'Friday',
  SAT: 'Saturday',
  SUN: 'Sunday',
};

export interface StructuredImage {
  url: string;
  width: number;
  height: number;
}

export interface SiteGraphInput {
  site: PublicSite;
  /** The shop's name as the site shows it (the page language's plain name until one is set). */
  shopName: string;
  locale: Locale;
  siteUrl: string;
  logoUrl: string;
  image?: StructuredImage;
}

type JsonObject = Record<string, unknown>;

/** The keys whose value is not empty: schema.org reads an empty string as a value. */
function present(fields: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== ''));
}

/** The Organization behind the site, by which every page's data names it. */
const organizationIdOf = (siteUrl: string) => `${siteUrl}/#organization`;

/** Open days with the same hours share one entry; closed days are left out. */
function openingHours(site: PublicSite): JsonObject[] {
  const groups = new Map<string, { opens: string; closes: string; days: string[] }>();
  for (const day of site.openingHours ?? []) {
    if (day.closed) continue;
    const key = `${day.opensAt}-${day.closesAt}`;
    const group = groups.get(key) ?? { opens: day.opensAt, closes: day.closesAt, days: [] };
    group.days.push(DAY_NAMES[day.day]);
    groups.set(key, group);
  }
  return [...groups.values()].map((group) => ({
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: group.days,
    opens: group.opens,
    closes: group.closes,
  }));
}

/**
 * The site's JSON-LD (§6.6.6): the WebSite, the Organization behind it, and the shop as an
 * AutoRental (a LocalBusiness) with its address, opening hours and an image. Empty fields are left
 * out rather than sent empty.
 */
export function siteGraph({ site, shopName, locale, siteUrl, logoUrl, image }: SiteGraphInput) {
  const organizationId = organizationIdOf(siteUrl);
  const contact = present({ telephone: site.phone, email: site.email });
  const hours = openingHours(site);
  const shop: JsonObject = {
    '@type': 'AutoRental',
    '@id': `${siteUrl}/#shop`,
    name: shopName,
    url: localizedUrl(siteUrl, locale, '/'),
    ...contact,
    ...(site.address && {
      address: {
        '@type': 'PostalAddress',
        streetAddress: site.address,
        addressLocality: SHOP_LOCALITY,
        addressCountry: SHOP_COUNTRY,
      },
    }),
    ...(hours.length > 0 && { openingHoursSpecification: hours }),
    ...(image && { image: { '@type': 'ImageObject', ...image } }),
    parentOrganization: { '@id': organizationId },
  };
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${siteUrl}/#website`,
        name: shopName,
        url: localizedUrl(siteUrl, locale, '/'),
        inLanguage: localeSettings[locale].languageTag,
        publisher: { '@id': organizationId },
      },
      {
        '@type': 'Organization',
        '@id': organizationId,
        name: shopName,
        url: siteUrl,
        logo: { '@type': 'ImageObject', url: logoUrl },
        ...contact,
      },
      shop,
    ] satisfies JsonObject[],
  };
}

/** The trail to a page, for a BreadcrumbList. */
export function breadcrumbs(items: readonly { name: string; url: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

/** A FAQPage of questions and their plain-text answers; a question with no answer is left out. */
export function faqPage(items: readonly { question: string; answer: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items
      .filter((item) => item.answer.trim() !== '')
      .map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: { '@type': 'Answer', text: item.answer },
      })),
  };
}

export interface BlogPostingInput {
  /** The guide's own address in its language. */
  url: string;
  headline: string;
  description: string;
  locale: Locale;
  siteUrl: string;
  /** The shop's name as the site shows it: it publishes every guide. */
  shopName: string;
  /** Empty for a guide that names no author: the shop is its author then. */
  authorName: string;
  /** The page that tells of the author, when it is on the web. */
  authorUrl?: string | undefined;
  image: ArticlePhoto | null;
  firstPublishedAt: string | null;
  /** The last update, the day the page shows. */
  updatedAt: string;
}

/** A guide as a BlogPosting. Its dates are those the page shows; what is not known is left out. */
export function blogPosting({
  url,
  headline,
  description,
  locale,
  siteUrl,
  shopName,
  authorName,
  authorUrl,
  image,
  firstPublishedAt,
  updatedAt,
}: BlogPostingInput): JsonObject {
  const shop: JsonObject = {
    '@type': 'Organization',
    '@id': organizationIdOf(siteUrl),
    name: shopName,
    url: siteUrl,
  };
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline,
    ...present({ description }),
    ...(image && {
      image: {
        '@type': 'ImageObject',
        url: `${siteUrl}${image.src}`,
        ...(image.width !== null &&
          image.height !== null && { width: image.width, height: image.height }),
      },
    }),
    author:
      authorName === ''
        ? shop
        : { '@type': 'Person', name: authorName, ...(authorUrl && { url: authorUrl }) },
    publisher: shop,
    datePublished: firstPublishedAt ?? updatedAt,
    dateModified: updatedAt,
    inLanguage: localeSettings[locale].languageTag,
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
  };
}
