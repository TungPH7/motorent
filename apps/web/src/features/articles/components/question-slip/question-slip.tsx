import { useTranslations } from 'next-intl';
import { CHAT_MARKS_URL } from '~/lib/chat/chat-marks';
import type { Locale } from '~/config/i18n';
import type { QuestionContact } from '~/lib/chat/question-contact';
import { keepFrenchMarks } from '~/lib/format/french-marks';
import { Headline } from '../paper/headline';
import { HEADLINE_PLACES } from '../paper/headline-places';
import print from '../paper/paper-type.module.css';
import { QuestionForm } from './question-form';
import styles from './question-slip.module.css';

export interface QuestionSlipProps {
  /** The chat app the question goes to (lib/chat/question-contact). */
  contact: QuestionContact;
  /** The shop's name as the site shows it. */
  shopName: string;
  locale: Locale;
}

/**
 * The slip at the end of the FAQ (approved drawing PaperFaq): a question that is not on the page goes
 * to the shop's chat in the guest's own words.
 */
export function QuestionSlip({ contact, shopName, locale }: QuestionSlipProps) {
  const t = useTranslations('faq.slip');
  const chat = useTranslations('chat');
  const app = chat(`apps.${contact.app}`);
  return (
    <section className={styles.slip}>
      <div>
        <Headline
          as="h2"
          title={keepFrenchMarks(t('title'), locale)}
          place={HEADLINE_PLACES.slip}
          className={styles.title}
        />
        <p className={`${print.text} ${styles.about}`}>{t('about')}</p>
      </div>
      <QuestionForm
        contact={contact}
        shopName={shopName}
        mark={`${CHAT_MARKS_URL}#${contact.app}`}
        words={{
          label: t('label'),
          greeting: t('greeting', { shop: shopName }),
          wechatId: contact.wechat && chat('wechatId', { id: contact.wechat.id }),
          send: contact.textHref === null ? chat('ring', { app }) : t('send', { app }),
        }}
      />
    </section>
  );
}
