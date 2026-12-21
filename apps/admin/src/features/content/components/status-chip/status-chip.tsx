import type { ArticleStatus } from '@motorent/contracts/articles';
import type { SiteLocale } from '@motorent/contracts/locales';
import { Badge, type BadgeTone } from '~/components/ui/badge/badge';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import styles from './status-chip.module.css';

export interface StatusChipProps {
  locale: SiteLocale;
  /** Null for a language nobody has written yet. */
  status: ArticleStatus | null;
  /** The Vietnamese tab changed since this one was saved. */
  stale: boolean;
}

const TONES: Record<ArticleStatus | 'NONE', BadgeTone> = {
  NONE: 'neutral',
  DRAFT: 'warn',
  PUBLISHED: 'good',
  CHANGED: 'changed',
};

/**
 * One language of an article: its code and state in words, tinted by state. A red dot (and words
 * for a screen reader) says the Vietnamese text changed since; colour is never the only signal.
 */
export function StatusChip({ locale, status, stale }: StatusChipProps) {
  const t = useDynamicTranslations();
  const key = status ?? 'NONE';
  return (
    <Badge tone={TONES[key]}>
      {t('content.chip', { locale, status: t(`content.status.${key}`) })}
      {stale && (
        <>
          <span aria-hidden="true" className={styles.dot} />
          <span className="visually-hidden">{t('content.staleHint')}</span>
        </>
      )}
    </Badge>
  );
}
