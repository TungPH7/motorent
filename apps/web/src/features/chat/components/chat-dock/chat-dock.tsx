import type { PublicSite } from '@motorent/contracts/public-site';
import { getTranslations } from 'next-intl/server';
import type { Locale } from '~/config/i18n';
import { chatDockData } from '../../model/chat-dock-data';
import { ChatDockView } from './chat-dock-view';

/**
 * The floating chat buttons (§6.6.4), worked out on the server: which apps, their links with the
 * language's ready message, and their marks. The client receives only the result, never the
 * contracts' schemas or the icon set. Nothing renders without an app or a phone.
 */
export async function ChatDock({
  site,
  shopName,
  locale,
  bikeName,
  giveWayTo,
}: {
  site: PublicSite;
  shopName: string;
  locale: Locale;
  /** On a model's page: the ready message names the bike (§6.6.4). */
  bikeName?: string;
  /** An element's id: the dock stays hidden while it is on screen (the home hero). */
  giveWayTo?: string;
}) {
  const t = await getTranslations({ locale, namespace: 'chat' });
  const { buttons, icons } = chatDockData(
    site,
    locale,
    bikeName ? t('prefillBike', { bike: bikeName }) : t('prefill'),
  );
  if (buttons.main.length === 0 && buttons.call === null) return null;
  // Without an element to give way to, no prop at all: an undefined one is still written out.
  return (
    <ChatDockView
      buttons={buttons}
      icons={icons}
      shopName={shopName}
      {...(giveWayTo ? { giveWayTo } : {})}
    />
  );
}
