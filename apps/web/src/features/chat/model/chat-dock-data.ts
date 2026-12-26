import type { PublicSite } from '@motorent/contracts/public-site';
import { serverEnv } from '~/config/env/server-env';
import type { Locale } from '~/config/i18n';
import { chatIconPaths, type ChatIconPaths } from '~/lib/chat/app-icons';
import { chatButtons, type ChatButtons } from '~/lib/chat/chat-buttons';
import { photoPath } from '~/lib/photos/photo-path';

export interface ChatDockData {
  buttons: ChatButtons;
  icons: ChatIconPaths;
}

/** Per answer of the api (getSite keeps one while it is fresh), per language and ready message. */
const known = new WeakMap<PublicSite, Map<string, ChatDockData>>();

/**
 * The dock's buttons and marks. A page renders two docks, its own and the one of the not-found
 * page that Next sends with every page; handed the same objects, React writes them into the page's
 * payload once and points the second dock at them: some 7 kB less on every page (170 B gzipped).
 */
export function chatDockData(site: PublicSite, locale: Locale, prefill: string): ChatDockData {
  const forSite = known.get(site) ?? new Map<string, ChatDockData>();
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
  const apps = [...buttons.main, ...buttons.more].map((button) => button.app);
  const data = { buttons, icons: chatIconPaths(apps) };
  forSite.set(key, data);
  return data;
}
