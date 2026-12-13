import { SiteChatDock } from '~/features/chat/components/chat-dock/site-chat-dock';
import { HomePage } from '~/features/site/components/home-page/home-page';
import { getBikeModels, getSite } from '~/lib/api/site-data';
import { pageLocale } from '~/lib/i18n/page-locale';

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await pageLocale(params);
  const [site, models] = await Promise.all([getSite(), getBikeModels()]);
  return (
    <>
      <HomePage site={site} models={models} locale={locale} now={new Date()} />
      <SiteChatDock locale={locale} />
    </>
  );
}
