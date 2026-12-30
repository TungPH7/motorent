import 'server-only';
import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { pageNumber } from './guide-pages';
import { loadGuideList } from './guide-list';
import { guideListPath, type GuideListAddress } from './guide-list-seo';

/**
 * The page an address like /guides/page/2 names. The first page has an address without a number:
 * asked for by number it moves there for good, when there is one. Anything else is a 404.
 */
export async function laterPage(
  segment: string,
  { locale, topic }: Omit<GuideListAddress, 'page'>,
): Promise<number> {
  const page = pageNumber(segment);
  if (page === null) notFound();
  if (page > 1) return page;
  if ((await loadGuideList({ locale, page, topic })) === null) notFound();
  permanentRedirect(`/${locale}${guideListPath({ page, topic })}`);
}

/** The metadata of such a page; nothing for one that moves on or is not there. */
export async function laterPageMetadata(
  segment: string,
  metadataOf: (page: number) => Promise<Metadata>,
): Promise<Metadata> {
  const page = pageNumber(segment);
  return page === null || page === 1 ? {} : metadataOf(page);
}
