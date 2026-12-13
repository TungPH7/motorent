import { SiteChatDock } from '~/features/chat/components/chat-dock/site-chat-dock';
import { PrivacyPage } from '~/features/site/components/privacy-page/privacy-page';
import { getSite } from '~/lib/api/site-data';
import { pageLocale } from '~/lib/i18n/page-locale';

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await pageLocale(params);
  const site = await getSite();
  return (
    <>
      <PrivacyPage site={site} locale={locale} />
      <SiteChatDock locale={locale} />
    </>
  );
}
