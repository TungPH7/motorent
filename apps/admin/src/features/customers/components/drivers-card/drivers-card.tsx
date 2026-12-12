import type { CustomerDetail } from '@motorent/contracts/customers';
import { Plus, UserCheck } from 'lucide-react';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { Card } from '~/components/ui/card/card';
import { DriverForm } from '~/components/rental/driver-form/driver-form';
import styles from './drivers-card.module.css';
import { useDriversCard } from './use-drivers-card';

export interface DriversCardProps {
  customer: CustomerDetail;
}

/** Who rides the bike: the guest, someone travelling with them, or both. */
export function DriversCard({ customer }: DriversCardProps) {
  const t = useTranslations('drivers');
  const { draft, canAddSelf, addDriver, addSelf, edit, close, formatDay } =
    useDriversCard(customer);
  return (
    <Card title={t('title')}>
      {customer.drivers.length === 0 && <p className={styles.empty}>{t('empty')}</p>}
      <ul className={styles.list}>
        {customer.drivers.map((driver) => (
          <li key={driver.id} className={styles.row}>
            <div className={styles.main}>
              <span className={styles.name}>{driver.fullName}</span>
              <span className={styles.meta}>
                {t(`licenseClasses.${driver.licenseClass}`)}
                {driver.licenseNumber !== null && <span>{driver.licenseNumber}</span>}
                {driver.licenseIssuedOn !== null && (
                  <span>{t('issuedOn', { date: formatDay(driver.licenseIssuedOn) })}</span>
                )}
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              aria-label={t('editOf', { name: driver.fullName })}
              onClick={() => edit(driver.id)}
            >
              {t('edit')}
            </Button>
          </li>
        ))}
      </ul>
      {draft ? (
        <DriverForm
          key={draft.mode === 'edit' ? draft.driver.id : 'new'}
          customerId={customer.id}
          draft={draft}
          onDone={close}
        />
      ) : (
        <div className={styles.actions}>
          {canAddSelf && (
            <Button variant="ghost" onClick={addSelf}>
              <UserCheck aria-hidden="true" className={styles.icon} />
              {t('selfDrive')}
            </Button>
          )}
          <Button variant="ghost" onClick={addDriver}>
            <Plus aria-hidden="true" className={styles.icon} />
            {t('add')}
          </Button>
        </div>
      )}
    </Card>
  );
}
