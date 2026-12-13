import { notFound } from 'next/navigation';
import { BikeDetailPage } from '~/features/bikes/components/bike-detail-page/bike-detail-page';
import { SiteChatDock } from '~/features/chat/components/chat-dock/site-chat-dock';
import { getBikeModels, getSite } from '~/lib/api/site-data';
import { pageLocale } from '~/lib/i18n/page-locale';

/** A model's page, found in the list the site already holds; an unknown slug is a 404. */
export default async function Page({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const locale = await pageLocale(params);
  const { slug } = await params;
  const [site, models] = await Promise.all([getSite(), getBikeModels()]);
  const model = models.find((candidate) => candidate.slug === slug);
  if (!model) notFound();
  return (
    <>
      <BikeDetailPage model={model} locale={locale} rates={site.rates} now={new Date()} />
      <SiteChatDock locale={locale} bikeName={model.name} />
    </>
  );
}
