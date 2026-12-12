import type { LicenseClass } from '@motorent/contracts/fleet';
import { TriangleAlert } from 'lucide-react';
import type { UseFormRegisterReturn } from 'react-hook-form';
import { useTranslations } from 'use-intl';
import { CheckboxField } from '~/components/ui/checkbox-field/checkbox-field';
import styles from './rider-undertaking.module.css';

export interface RiderUndertakingProps {
  /** Riders short of the licence the bike needs. */
  lacking: readonly { id: string; fullName: string; licenseClass: LicenseClass }[];
  needed: LicenseClass;
  error: string | undefined;
  /** The form's `unlicensedAcknowledged` box. */
  registration: UseFormRegisterReturn;
}

/** Who rides without the licence the bike needs, and the box for the guest's signed undertaking. */
export function RiderUndertaking({ lacking, needed, error, registration }: RiderUndertakingProps) {
  const t = useTranslations('contracts');
  return (
    <>
      <ul className={styles.warning}>
        {lacking.map((driver) => (
          <li key={driver.id}>
            <TriangleAlert aria-hidden="true" className={styles.icon} />
            {t('unlicensedRider', { name: driver.fullName, held: driver.licenseClass, needed })}
          </li>
        ))}
      </ul>
      <CheckboxField label={t('unlicensedAcknowledged')} error={error} {...registration} />
    </>
  );
}
