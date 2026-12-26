import type { PublicSite } from '@motorent/contracts/public-site';
import { getTranslations } from 'next-intl/server';
import { serverEnv } from '~/config/env/server-env';
import type { Locale } from '~/config/i18n';
import { chatIconPaths } from '~/lib/chat/app-icons';
import { chatButtons } from '~/lib/chat/chat-buttons';
import { photoPath } from '~/lib/photos/photo-path';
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
  // The QR comes through the site itself (/photos), the only image origin the CSP allows.
  const buttons = chatButtons(
    locale,
    {
      ...site,
      wechatQrUrl: site.wechatQrUrl && photoPath(site.wechatQrUrl, serverEnv().S3_PUBLIC_BASE_URL),
    },
    bikeName ? t('prefillBike', { bike: bikeName }) : t('prefill'),
  );
  if (buttons.main.length === 0 && buttons.call === null) return null;
  const apps = [...buttons.main, ...buttons.more].map((button) => button.app);
  return (
    <ChatDockView
      buttons={buttons}
      icons={chatIconPaths(apps)}
      shopName={shopName}
      giveWayTo={giveWayTo}
    />
  );
}
