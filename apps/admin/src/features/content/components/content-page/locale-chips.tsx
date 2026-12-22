import { ARTICLE_TAB_ORDER, type ArticleListItem } from '@motorent/contracts/articles';
import { StatusChip } from '../status-chip/status-chip';
import styles from './content-page.module.css';

/** One chip per language: what the tab is, or that it was never written. */
export function LocaleChips({ tabs }: { tabs: ArticleListItem['tabs'] }) {
  return (
    <span className={styles.chips}>
      {ARTICLE_TAB_ORDER.map((locale) => {
        const tab = tabs.find((candidate) => candidate.locale === locale);
        return (
          <StatusChip
            key={locale}
            locale={locale}
            status={tab?.status ?? null}
            stale={tab?.stale ?? false}
          />
        );
      })}
    </span>
  );
}
