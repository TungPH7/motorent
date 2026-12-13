import { BikeListPage } from '~/features/bikes/components/bike-list-page/bike-list-page';
import { SiteChatDock } from '~/features/chat/components/chat-dock/site-chat-dock';
import { getBikeModels, getSite } from '~/lib/api/site-data';
import { pageLocale } from '~/lib/i18n/page-locale';

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await pageLocale(params);
  const [site, models] = await Promise.all([getSite(), getBikeModels()]);
  return (
    <>
      <BikeListPage models={models} locale={locale} rates={site.rates} now={new Date()} />
      <SiteChatDock locale={locale} />
    </>
  );
}
