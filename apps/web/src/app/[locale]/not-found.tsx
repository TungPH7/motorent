import { getLocale } from 'next-intl/server';
import { defaultLocale, isLocale } from '~/config/i18n';
import { SiteChatDock } from '~/features/chat/components/chat-dock/site-chat-dock';
import { NotFoundView } from '~/features/site/components/not-found-view';

export default async function NotFound() {
  const active = await getLocale();
  return (
    <>
      <NotFoundView />
      <SiteChatDock locale={isLocale(active) ? active : defaultLocale} />
    </>
  );
}
