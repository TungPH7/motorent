import type { ChatSite } from '~/lib/chat/chat-buttons';
import type { QuestionContact } from '~/lib/chat/question-contact';
// The articles' own parts first, then the paper's, this page's styles after them. The build cuts the
// stylesheets along this order: in another one it made seven of them here, and split those of the
// guides and of the site's other pages too (scripts/check-stylesheets.mjs).
import '../article-body/article-body';
import { PaperSheet } from '../paper/paper-sheet';
import { GiantTitle } from '../paper/giant-title';
import { Headline } from '../paper/headline';
import { HEADLINE_PLACES } from '../paper/headline-places';
import { Steady } from '../paper/steady';
import { FaqLetter } from './faq-letter';
import { FaqAnswer, type FaqAnswerProps } from './faq-answer';
import { QuestionSlip } from '../question-slip/question-slip';
import { PostmarkDrawing } from './postmark';
import { OpenLetter } from './open-letter';
import { QuestionList } from './question-list';
import tokens from './faq-tokens.module.css';
import styles from './faq-page.module.css';
import { useFaqPage, type FaqPageInput } from './use-faq-page';

export interface FaqPageProps extends FaqPageInput {
  photos: FaqAnswerProps['photos'];
  /** The shop's chat apps, for the chat buttons block of an answer. */
  site: ChatSite;
  /** Where a question that is not here goes; null when the shop has no chat app on. */
  contact: QuestionContact | null;
  /** The shop's name as the site shows it. */
  shopName: string;
}

/**
 * The FAQ as the shop's post (approved drawings PaperFaq and PaperFaqMany): each question an airmail
 * letter with its answer, and a slip to write one that is not here. A long FAQ folds its letters.
 */
export function FaqPage({ photos, site, contact, shopName, ...input }: FaqPageProps) {
  const { article, locale } = input;
  const view = useFaqPage(input);
  const answer = { photos, shopValues: article.shopValues, locale, chatSite: site };
  return (
    <PaperSheet tiles="blue">
      <div className={tokens.tokens} data-long={view.isLong || undefined}>
        <GiantTitle title={view.title} className={styles.title} />
        <p className={styles.name}>
          <Steady words={view.name} />
        </p>
        {view.about !== '' && (
          <p className={styles.about}>
            <Steady words={view.about} />
          </p>
        )}
        <FaqAnswer content={input.sections.intro} isIntro {...answer} />
        <QuestionList label={view.listLabel} parts={view.list} />
        {view.groups.length > 0 && <PostmarkDrawing {...view.postmark} />}
        {view.groups.map(({ title, intro, letters }) => (
          <section key={letters[0]?.id} className={styles.group}>
            {title && (
              <Headline
                as="h2"
                id={title.id}
                title={title.text}
                place={HEADLINE_PLACES.group}
                className={styles.heading}
              />
            )}
            <FaqAnswer content={intro} isIntro {...answer} />
            <div className={styles.letters}>
              {letters.map((letter) => (
                <FaqLetter
                  key={letter.id}
                  letter={letter}
                  as={title ? 'h3' : 'h2'}
                  startsOpen={view.isLong ? letter.place === 0 : null}
                  {...answer}
                />
              ))}
            </div>
          </section>
        ))}
        {contact && <QuestionSlip contact={contact} shopName={shopName} locale={locale} />}
        {view.isLong && <OpenLetter />}
      </div>
    </PaperSheet>
  );
}
