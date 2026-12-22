import { ARTICLE_TAB_ORDER } from '@motorent/contracts/articles';
import type { SiteLocale } from '@motorent/contracts/locales';
import { useTranslations } from 'use-intl';
import type { TabStates } from '../../model/tab-states';
import { StatusChip } from '../status-chip/status-chip';
import styles from './locale-tabs.module.css';

export const localeTabId = (locale: SiteLocale) => `article-tab-${locale}`;
export const localePanelId = (locale: SiteLocale) => `article-panel-${locale}`;

export interface LocaleTabsProps {
  active: SiteLocale;
  tabs: TabStates;
  /** A new article has one tab to write; the others open after its first save. */
  locked: boolean;
  onSelect: (locale: SiteLocale) => void;
}

/** The six languages of an article, each with its state chip. */
export function LocaleTabs({ active, tabs, locked, onSelect }: LocaleTabsProps) {
  const t = useTranslations('content');
  return (
    <div role="tablist" aria-label={t('tabsLabel')} className={styles.tabs}>
      {ARTICLE_TAB_ORDER.map((locale) => (
        <button
          key={locale}
          type="button"
          role="tab"
          id={localeTabId(locale)}
          aria-selected={locale === active}
          aria-controls={localePanelId(locale)}
          disabled={locked && locale !== active}
          className={styles.tab}
          onClick={() => onSelect(locale)}
        >
          <StatusChip locale={locale} status={tabs[locale].status} stale={tabs[locale].stale} />
        </button>
      ))}
    </div>
  );
}
