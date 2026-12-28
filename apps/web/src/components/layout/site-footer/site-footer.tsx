import type { SitePage } from '@motorent/contracts/articles';
import type { PublicSite } from '@motorent/contracts/public-site';
import { useLocale, useTranslations } from 'next-intl';
import type { CSSProperties } from 'react';
import { defaultLocale, isLocale } from '~/config/i18n';
import { PAGE_PATHS, ROUTES } from '~/config/routes';
import { Link } from '~/i18n/navigation';
import { siteChatButtons } from '~/lib/chat/site-chat-buttons';
import { shopDisplayName } from '~/lib/site/shop-name';
import { CookieSettingsButton } from '../cookie-settings-button/cookie-settings-button';
import { FooterChatButton } from '../footer-chat-button/footer-chat-button';
import { LanguagePicker } from '../language-picker/language-picker';
import { ShopWordmark } from '../shop-wordmark/shop-wordmark';
import styles from './site-footer.module.css';

/** The privacy page is always there: without a CMS article it shows its built-in text. */
const ALWAYS_LINKED: SitePage = 'PRIVACY';

/** The pages of the last line, in its order; the questions stand with the main pages. */
const LAST_LINE_PAGES: readonly SitePage[] = [ALWAYS_LINKED, 'ABOUT', 'CONTACT', 'TERMS'];

/**
 * The browser never keeps the footer still while the page grows above it (ruling P-20). On the
 * home page a fast reader may reach the foot before the story mounts; with the footer as the
 * scroll anchor, the story would open above the screen and frames 4–9 would go by unseen. In the
 * HTML rather than a sheet: it adds nothing to the render-blocking stylesheets, and a rule that
 * comes with the story is too late for WebKit, which keeps the anchor it already chose.
 */
const NEVER_AN_ANCHOR: CSSProperties = { overflowAnchor: 'none' };

export interface SiteFooterProps {
  site: PublicSite;
  year: number;
  /** The site pages the CMS has published in this language. */
  livePages: readonly SitePage[];
  /** This language has a guide. */
  showGuides: boolean;
  /** Measurement is on: the guest may reopen the cookie banner from here. */
  showCookieSettings?: boolean;
}

/**
 * The dark card at the foot of every page (board StoryC): the shop's name, the main pages, the
 * first chat app, then the year, the other live pages and the languages. The shop's address, phone
 * and hours are on the contact page, once the CMS has published one in this language, and in the
 * page's structured data.
 */
export function SiteFooter({
  site,
  year,
  livePages,
  showGuides,
  showCookieSettings = false,
}: SiteFooterProps) {
  const t = useTranslations('footer');
  const tSite = useTranslations('site');
  const tNav = useTranslations('nav');
  const tHome = useTranslations('home');
  const tChat = useTranslations('chat');
  const active = useLocale();
  const locale = isLocale(active) ? active : defaultLocale;
  const name = shopDisplayName(site) || tSite('fallbackName');
  const chat = siteChatButtons(site, locale, tChat('prefill'));
  const [firstChat] = chat.main;
  const mainPages = [
    { href: ROUTES.bikes, text: tNav('bikes') },
    { href: ROUTES.prices, text: tNav('prices') },
    ...(showGuides ? [{ href: ROUTES.guides, text: tNav('guides') }] : []),
    ...(livePages.includes('FAQ') ? [{ href: PAGE_PATHS.FAQ, text: tNav('pages.FAQ') }] : []),
  ];
  const otherPages = LAST_LINE_PAGES.filter(
    (page) => page === ALWAYS_LINKED || livePages.includes(page),
  );
  return (
    <footer className={styles.footer} style={NEVER_AN_ANCHOR}>
      <div className={styles.card}>
        <div className={styles.shop}>
          <div className={styles.name}>
            <ShopWordmark name={name} />
          </div>
          <p className={styles.tagline}>{tHome('title')}</p>
        </div>
        <nav className={styles.nav} aria-label={t('navLabel')}>
          {mainPages.map(({ href, text }) => (
            <Link key={href} href={href}>
              {text}
            </Link>
          ))}
        </nav>
        {firstChat && (
          <div className={styles.chat}>
            <FooterChatButton
              button={firstChat}
              label={tChat('ring', { app: tChat(`apps.${firstChat.app}`) })}
              wechat={chat.wechat}
              shopName={name}
            />
          </div>
        )}
        <div className={styles.lastLine}>
          <ul role="list" className={styles.about} aria-label={t('aboutLabel')}>
            <li>{t('rights', { year, shop: name })}</li>
            {otherPages.map((page) => (
              <li key={page}>
                <Link href={PAGE_PATHS[page]}>{tNav(`pages.${page}`)}</Link>
              </li>
            ))}
            {showCookieSettings && (
              <li>
                <CookieSettingsButton />
              </li>
            )}
          </ul>
          <div className={styles.language}>
            <LanguagePicker placement="footer" />
          </div>
        </div>
      </div>
    </footer>
  );
}
