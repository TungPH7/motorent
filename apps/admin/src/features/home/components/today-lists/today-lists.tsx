import { Link } from 'react-router';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import styles from './today-lists.module.css';
import { useTodayLists } from './use-today-lists';

/** Xe sắp giao, xe sắp trả (ADM-HOME01): late first, then today, then tomorrow. */
export function TodayLists() {
  const t = useTranslations('home');
  const tc = useTranslations('common');
  const lists = useTodayLists();
  if (lists.isLoading) return <p role="status">{tc('loading')}</p>;
  if (lists.isError) {
    return (
      <div role="alert">
        <Button variant="ghost" size="sm" onClick={lists.retry}>
          {tc('retry')}
        </Button>
      </div>
    );
  }
  return (
    <>
      {lists.rentals !== null && <p className={styles.rentals}>{t('rentals', lists.rentals)}</p>}
      {lists.nothingDue && <p className={styles.empty}>{t('nothingDue')}</p>}
      {lists.pickups.length > 0 && (
        <section aria-labelledby="today-pickups" className={styles.section}>
          <h2 id="today-pickups" className={styles.heading}>
            {t('pickups')}
          </h2>
          {lists.pickups.map(({ group, items }) => (
            <div key={group} className={styles.group}>
              <h3 className={styles.groupTitle}>
                {t(`groups.${group === 'LATE' ? 'LATE_PICKUP' : group}`)}
              </h3>
              <ul className={styles.list}>
                {items.map((hold) => (
                  <li key={hold.id} className={styles.row}>
                    <Link to={`/holds/${hold.id}`} className={styles.link}>
                      <span className={styles.name}>{hold.customer.fullName}</span>
                      <span>
                        {hold.vehicle.plate} · {lists.time(hold.pickupAt)}
                      </span>
                      {hold.delivery !== null && (
                        <span className={styles.muted}>
                          {t('delivery', { address: hold.delivery.address })}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}
      {lists.returns.length > 0 && (
        <section aria-labelledby="today-returns" className={styles.section}>
          <h2 id="today-returns" className={styles.heading}>
            {t('returns')}
          </h2>
          {lists.returns.map(({ group, items }) => (
            <div key={group} className={styles.group}>
              <h3 className={styles.groupTitle}>
                {t(`groups.${group === 'LATE' ? 'LATE_RETURN' : group}`)}
              </h3>
              <ul className={styles.list}>
                {items.map((contract) => (
                  <li key={contract.id} className={styles.row}>
                    <Link to={`/contracts/${contract.id}`} className={styles.link}>
                      <span className={styles.name}>{contract.customer.fullName}</span>
                      <span>
                        {contract.vehicle.plate} · {lists.time(contract.returnAt)}
                      </span>
                    </Link>
                    {group === 'LATE' && (
                      <Link to={`/contracts/${contract.id}/return`} className={styles.action}>
                        {t('returnBike')}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}
    </>
  );
}
