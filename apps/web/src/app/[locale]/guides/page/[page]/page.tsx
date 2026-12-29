import type { Metadata } from 'next';
import { guideListMetadata } from '~/lib/articles/guide-list-seo';
import { laterPage, laterPageMetadata } from '~/lib/articles/later-page';
import { metadataLocale } from '~/lib/i18n/metadata-locale';
import { pageLocale } from '~/lib/i18n/page-locale';
import { FrontRoute } from '../../front-route';

interface PageProps {
  params: Promise<{ locale: string; page: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { page: segment } = await params;
  const locale = await metadataLocale(params);
  return laterPageMetadata(segment, (page) => guideListMetadata({ locale, page }));
}

/** The older guides, twelve a page: /guides/page/2 and on; /guides/page/1 is /guides. */
export default async function Page({ params }: PageProps) {
  const { page: segment } = await params;
  const locale = await pageLocale(params);
  return FrontRoute({ locale, page: await laterPage(segment, { locale }) });
}
