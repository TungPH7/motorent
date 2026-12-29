import type { Metadata } from 'next';
import { guideListMetadata } from '~/lib/articles/guide-list-seo';
import { metadataLocale } from '~/lib/i18n/metadata-locale';
import { pageLocale } from '~/lib/i18n/page-locale';
import { FrontRoute } from './front-route';

interface PageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  return guideListMetadata({ locale: await metadataLocale(params), page: 1 });
}

/** The guides as a newspaper, the newest twelve; the older ones are on /guides/page/<n>. */
export default async function Page({ params }: PageProps) {
  return FrontRoute({ locale: await pageLocale(params), page: 1 });
}
