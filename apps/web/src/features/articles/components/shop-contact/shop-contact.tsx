import type { PublicSite } from '@motorent/contracts/public-site';
import { useTranslations } from 'next-intl';
import type { Locale } from '~/config/i18n';
import { ContactLink } from '~/components/contact-link/contact-link';
import { ShopDetails } from '~/components/layout/shop-details/shop-details';
import { chatButtons } from '~/lib/chat/chat-buttons';
import page from '~/styles/page.module.css';
import styles from './shop-contact.module.css';

/**
 * Where to find the shop, for the contact page: its address (with a map link), phone, email,
 * opening hours and the chat apps that are on, all from A2's settings. Each part the shop has not
 * set is left out. The chat apps are plain links here; the page's chat dock is the quick way.
 */
export function ShopContact({ site, locale }: { site: PublicSite; locale: Locale }) {
  const t = useTranslations('pages.contact');
  const tChat = useTranslations('chat');
  const buttons = chatButtons(locale, site, tChat('prefill'));
  const apps = [...buttons.main, ...buttons.more];
  return (
    <div className={styles.contact}>
      <ShopDetails site={site} locale={locale} idPrefix="contact" mapLinkLabel={t('openMap')} />
      {apps.length > 0 && (
        <section aria-labelledby="contact-chat" className={styles.block}>
          <h2 id="contact-chat" className={styles.heading}>
            {t('chatHeading')}
          </h2>
          <ul className={page.plainList}>
            {apps.map(({ app, href }) => (
              <li key={app}>
                {href === null ? (
                  <span>{tChat('wechatId', { id: buttons.wechat?.id ?? '' })}</span>
                ) : (
                  <ContactLink method={app} href={href} target="_blank" rel="noopener noreferrer">
                    {tChat(`apps.${app}`)}
                  </ContactLink>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
