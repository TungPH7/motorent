import { useTranslations } from 'next-intl';
import { ContactLink } from '~/components/contact-link/contact-link';
import type { Locale } from '~/config/i18n';
import { appColours } from '~/lib/chat/app-colours';
import { chatButtons, type ChatSite } from '~/lib/chat/chat-buttons';
import { CHAT_MARKS_URL } from '~/lib/chat/chat-marks';
import styles from './guide-chat.module.css';

/**
 * The shop's main chat apps in a guide, each in its own colour with its mark and where it leads
 * ("Chat on WhatsApp"). Plain links, as in the other articles (article-chat); WeChat, which has none,
 * shows its ID.
 */
export function GuideChat({ site, locale }: { site: ChatSite; locale: Locale }) {
  const t = useTranslations('chat');
  const { main, wechat } = chatButtons(locale, site, t('prefill'));
  if (main.length === 0) return null;
  return (
    <div role="group" aria-label={t('articleLabel')} className={styles.group}>
      {main.map(({ app, href }) =>
        href === null ? (
          <span key={app} className={styles.id}>
            {t('wechatId', { id: wechat?.id ?? '' })}
          </span>
        ) : (
          <ContactLink
            key={app}
            method={app}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.link}
            style={appColours(app)}
          >
            <svg className={styles.mark} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <use href={`${CHAT_MARKS_URL}#${app}`} />
            </svg>
            {t('ring', { app: t(`apps.${app}`) })}
          </ContactLink>
        ),
      )}
    </div>
  );
}
