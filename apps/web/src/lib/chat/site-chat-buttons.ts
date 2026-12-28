import type { PublicSite } from '@motorent/contracts/public-site';
import { serverEnv } from '~/config/env/server-env';
import type { Locale } from '~/config/i18n';
import { chatButtons, type ChatButtons } from '~/lib/chat/chat-buttons';
import { photoPath } from '~/lib/photos/photo-path';

/** Per answer of the api (getSite keeps one while it is fresh), per language and ready message. */
const known = new WeakMap<PublicSite, Map<string, ChatButtons>>();

/**
 * The chat buttons of a page: the dock's, the hero's ring and the footer's. A page renders two
 * docks, its own and the one of the not-found page that Next sends with every page; handed the same
 * object, React writes it into the page's payload once and points the others at it.
 */
export function siteChatButtons(site: PublicSite, locale: Locale, prefill: string): ChatButtons {
  const forSite = known.get(site) ?? new Map<string, ChatButtons>();
  known.set(site, forSite);
  const key = `${locale} ${prefill}`;
  const saved = forSite.get(key);
  if (saved) return saved;
  // The QR comes through the site itself (/photos), the only image origin the CSP allows.
  const buttons = chatButtons(
    locale,
    {
      ...site,
      wechatQrUrl: site.wechatQrUrl && photoPath(site.wechatQrUrl, serverEnv().S3_PUBLIC_BASE_URL),
    },
    prefill,
  );
  forSite.set(key, buttons);
  return buttons;
}
