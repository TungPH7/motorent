import { getTranslations } from 'next-intl/server';
import type { Locale } from '~/config/i18n';
import { getSite } from '~/lib/api/site-data';
import { shopDisplayName } from '~/lib/site/shop-name';
import { ChatDock } from './chat-dock';

/**
 * The chat buttons a page puts at its end, with the shop's channels read on the server. With
 * `giveWayTo` (an element's id), the dock stays hidden while that element is on screen.
 */
export async function SiteChatDock({
  locale,
  bikeName,
  bikeMessages,
  giveWayTo,
}: {
  locale: Locale;
  bikeName?: string;
  bikeMessages?: Readonly<Record<string, string>>;
  giveWayTo?: string;
}) {
  const site = await getSite();
  const t = await getTranslations({ locale, namespace: 'site' });
  return (
    <ChatDock
      site={site}
      shopName={shopDisplayName(site) || t('fallbackName')}
      locale={locale}
      {...(bikeName ? { bikeName } : {})}
      {...(bikeMessages ? { bikeMessages } : {})}
      {...(giveWayTo ? { giveWayTo } : {})}
    />
  );
}
