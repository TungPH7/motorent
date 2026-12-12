import { useTranslations } from 'use-intl';
import { Card } from '~/components/ui/card/card';
import styles from './quote-panel.module.css';
import type { Quote } from './use-quote';

/** What the hold would cost at listed prices; the contract records the real amounts. */
export function QuotePanel({ quote }: { quote: Quote | null }) {
  const t = useTranslations('holds.quote');
  const tc = useTranslations('common');
  return (
    <Card title={t('title')}>
      {quote === null ? (
        <p className={styles.note}>{t('incomplete')}</p>
      ) : (
        <>
          <dl className={styles.rows}>
            <div className={styles.row}>
              <dt>{t('rent')}</dt>
              <dd className={styles.amount}>{tc('vnd', { amount: quote.rent.totalVnd })}</dd>
            </div>
            <p className={styles.detail}>
              {t('duration', { days: quote.rent.days, hours: quote.rent.extraHours })}
              {quote.rent.capped && ` · ${t('capped')}`}
            </p>
            {quote.deliveryFeeVnd !== null && (
              <div className={styles.row}>
                <dt>{t('deliveryFee')}</dt>
                <dd className={styles.amount}>
                  {quote.deliveryFeeVnd === undefined
                    ? t('needsDistance')
                    : tc('vnd', { amount: quote.deliveryFeeVnd })}
                </dd>
              </div>
            )}
            <div className={[styles.row, styles.total].join(' ')}>
              <dt>{t('total')}</dt>
              <dd className={styles.amount}>{tc('vnd', { amount: quote.totalVnd })}</dd>
            </div>
          </dl>
          <p className={styles.note}>{t('note')}</p>
        </>
      )}
    </Card>
  );
}
