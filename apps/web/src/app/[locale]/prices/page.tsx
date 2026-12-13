import { SiteChatDock } from '~/features/chat/components/chat-dock/site-chat-dock';
import { PricesPage } from '~/features/site/components/prices-page/prices-page';
import { getBikeModels, getSite } from '~/lib/api/site-data';
import { pageLocale } from '~/lib/i18n/page-locale';

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await pageLocale(params);
  const [site, models] = await Promise.all([getSite(), getBikeModels()]);
  return (
    <>
      <PricesPage site={site} models={models} locale={locale} />
      <SiteChatDock locale={locale} />
    </>
  );
}
