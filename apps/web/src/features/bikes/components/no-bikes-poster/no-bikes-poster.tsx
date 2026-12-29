import type { PublicSite } from '@motorent/contracts/public-site';
import { useTranslations } from 'next-intl';
import { ContactLink } from '~/components/contact-link/contact-link';
import type { Locale } from '~/config/i18n';
import { CHAT_MARKS_URL } from '~/lib/chat/chat-marks';
import { siteChatButtons } from '~/lib/chat/site-chat-buttons';
// The tokens a model's page shares come before the board's own: Next cuts the stylesheets by the
// order of the imports (next.config.ts, scripts/check-stylesheets.mjs).
import tokens from '../poster-board/poster-tokens.module.css';
import boardTokens from '../poster-board/board-tokens.module.css';
import board from '../poster-board/poster-board.module.css';
import styles from './no-bikes-poster.module.css';

/** The page with no bike to show: one poster that says so, and a way to write to the shop. */
export function NoBikesPoster({ site, locale }: { site: PublicSite; locale: Locale }) {
  const t = useTranslations('bikes');
  const chat = useTranslations('chat');
  // WeChat has no link; the dock's own button opens its sheet.
  const app = siteChatButtons(site, locale, chat('prefill')).main.find(({ href }) => href !== null);
  return (
    <main id="main" className={`${tokens.tokens} ${boardTokens.tokens} ${board.main}`}>
      <div className={`${tokens.palette} ${board.board}`} data-palette="yellow">
        <h1 className={board.title}>{t('title')}</h1>
        <div className={styles.poster}>
          <p className={styles.text}>{t('empty')}</p>
          {app?.href && (
            <ContactLink
              method={app.app}
              href={app.href}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.message}
            >
              <svg viewBox="0 0 24 24" className={styles.mark} aria-hidden="true" focusable="false">
                <use href={`${CHAT_MARKS_URL}#${app.app}`} />
              </svg>
              {t('poster.message')}
            </ContactLink>
          )}
        </div>
      </div>
    </main>
  );
}
