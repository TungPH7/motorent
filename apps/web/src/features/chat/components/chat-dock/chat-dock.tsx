import type { PublicSite } from '@motorent/contracts/public-site';
import { getTranslations } from 'next-intl/server';
import type { Locale } from '~/config/i18n';
import { chatIconPaths } from '~/lib/chat/app-icons';
import { chatButtons } from '~/lib/chat/chat-buttons';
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
}: {
  site: PublicSite;
  shopName: string;
  locale: Locale;
}) {
  const t = await getTranslations({ locale, namespace: 'chat' });
  const buttons = chatButtons(locale, site, t('prefill'));
  if (buttons.main.length === 0 && buttons.call === null) return null;
  const apps = [...buttons.main, ...buttons.more].map((button) => button.app);
  return <ChatDockView buttons={buttons} icons={chatIconPaths(apps)} shopName={shopName} />;
}
