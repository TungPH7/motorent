import { useTranslations } from 'next-intl';
import { useId, type CSSProperties } from 'react';
import page from '../bike-detail-page/bike-detail-page.module.css';
import styles from './price-bars.module.css';
import { usePriceBars, type PriceBar, type PriceBarsProps } from './use-price-bars';

/** What a longer plan costs a day, and the estimate in the guest's own money. */
function BarSide({ bar: { perDay, estimate } }: { bar: PriceBar }) {
  if (perDay === null && estimate === null) return null;
  return (
    <span className={styles.side}>
      {perDay !== null && <span className={styles.perDay}>{perDay}</span>}
      {perDay !== null && estimate !== null && ' '}
      {estimate !== null && <span className={styles.estimate}>{estimate}</span>}
    </span>
  );
}

/**
 * The prices as bars from the page's edge, each as long as its price for one day: the longer the
 * rental, the shorter the bar. Then the deposit and the price of an extra hour.
 */
export function PriceBars(props: PriceBarsProps) {
  const t = useTranslations('bikes');
  const { title, bars, notes } = usePriceBars(props);
  const titleId = useId();
  if (bars.length === 0) return null;
  return (
    <section aria-labelledby={titleId} className={styles.prices}>
      <h2 id={titleId} className={`${page.heading} ${styles.title}`}>
        {title}
      </h2>
      <ul role="list" className={styles.bars}>
        {bars.map((bar) => (
          <li
            key={bar.key}
            className={styles.row}
            style={{ '--share': bar.share } as CSSProperties}
            data-plan={bar.key}
            data-full={bar.full ? '' : undefined}
          >
            <span className={styles.bar}>
              <span className={styles.plan}>
                <span className={styles.name}>{bar.name}</span>{' '}
                <b className={styles.price}>{bar.price}</b>
              </span>{' '}
              {bar.inside && <BarSide bar={bar} />}
            </span>
            {!bar.inside && <BarSide bar={bar} />}
          </li>
        ))}
      </ul>
      <p className={styles.notes}>
        {t.rich('rates.notes', { ...notes, amount: (chunks) => <b>{chunks}</b> })}
      </p>
    </section>
  );
}
