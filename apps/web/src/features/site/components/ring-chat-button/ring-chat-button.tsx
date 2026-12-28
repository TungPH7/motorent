import type { PublicSite } from '@motorent/contracts/public-site';
import { useTranslations } from 'next-intl';
import { localeSettings, type Locale } from '~/config/i18n';
import { siteChatButtons } from '~/lib/chat/site-chat-buttons';
import { ringText } from '~/lib/format/ring-text';
import { shopDisplayName } from '~/lib/site/shop-name';
import { RingChatButtonView } from './ring-chat-button-view';

export interface RingChatButtonProps {
  site: PublicSite;
  locale: Locale;
}

/**
 * The hero's round chat button (spec §5.8): "CHAT ON {app} ·" runs round it, and it opens the
 * first chat app of the page's language, the same as the dock's first button. Worked out on the
 * server, like the dock: the client gets the link and the words, never the contracts' schemas.
 * Nothing renders when no chat app is on.
 */
export function RingChatButton({ site, locale }: RingChatButtonProps) {
  const t = useTranslations('chat');
  const tSite = useTranslations('site');
  const buttons = siteChatButtons(site, locale, t('prefill'));
  const button = buttons.main[0];
  if (!button) return null;
  const label = t('ring', { app: t(`apps.${button.app}`) });
  return (
    <RingChatButtonView
      button={button}
      label={label}
      ringText={ringText(label, localeSettings[locale].languageTag)}
      wechat={buttons.wechat}
      shopName={shopDisplayName(site) || tSite('fallbackName')}
    />
  );
}
