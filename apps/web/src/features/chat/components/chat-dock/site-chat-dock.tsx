import { getTranslations } from 'next-intl/server';
import type { Locale } from '~/config/i18n';
import { getSite } from '~/lib/api/site-data';
import { shopDisplayName } from '~/lib/site/shop-name';
import { ChatDock } from './chat-dock';

/** The chat buttons a page puts at its end, with the shop's channels read on the server. */
export async function SiteChatDock({ locale, bikeName }: { locale: Locale; bikeName?: string }) {
  const site = await getSite();
  const t = await getTranslations({ locale, namespace: 'site' });
  return (
    <ChatDock
      site={site}
      shopName={shopDisplayName(site) || t('fallbackName')}
      locale={locale}
      {...(bikeName ? { bikeName } : {})}
    />
  );
}
