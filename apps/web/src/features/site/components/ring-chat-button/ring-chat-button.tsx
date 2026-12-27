import type { PublicSite } from '@motorent/contracts/public-site';
import { useTranslations } from 'next-intl';
import { serverEnv } from '~/config/env/server-env';
import { localeSettings, type Locale } from '~/config/i18n';
import { chatButtons } from '~/lib/chat/chat-buttons';
import { ringText } from '~/lib/format/ring-text';
import { photoPath } from '~/lib/photos/photo-path';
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
  // The QR comes through the site itself (/photos), the only image origin the CSP allows.
  const buttons = chatButtons(
    locale,
    {
      ...site,
      wechatQrUrl: site.wechatQrUrl && photoPath(site.wechatQrUrl, serverEnv().S3_PUBLIC_BASE_URL),
    },
    t('prefill'),
  );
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
