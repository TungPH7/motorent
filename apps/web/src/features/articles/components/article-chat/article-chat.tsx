import { useTranslations } from 'next-intl';
import type { Locale } from '~/config/i18n';
import { ContactLink } from '~/components/contact-link/contact-link';
import { chatButtons, type ChatSite } from '~/lib/chat/chat-buttons';
import styles from './article-chat.module.css';

/**
 * The shop's main chat apps as buttons inside an article (the `chatButtons` block). Plain links,
 * so they work without JavaScript; WeChat has no link, so its ID is shown as text. Nothing is
 * drawn when the shop has no app on.
 */
export function ArticleChat({ site, locale }: { site: ChatSite; locale: Locale }) {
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
          >
            {t(`apps.${app}`)}
          </ContactLink>
        ),
      )}
    </div>
  );
}
