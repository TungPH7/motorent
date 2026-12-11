import type { BikeModel, Vehicle } from '@motorent/contracts/fleet';
import type { Location } from '@motorent/contracts/locations';
import { useTranslations } from 'use-intl';
import { Card } from '~/components/ui/card/card';
import { SwitchField } from '~/components/ui/switch-field/switch-field';
import { useTechnicalStatus } from '../../model/use-technical-status';
import styles from './vehicle-form-page.module.css';

export interface VehicleViewProps {
  vehicle: Vehicle;
  model: BikeModel | undefined;
  location: Location | undefined;
}

/** What staff see of a vehicle: its details and the one switch they may use. */
export function VehicleView({ vehicle, model, location }: VehicleViewProps) {
  const t = useTranslations();
  const status = useTechnicalStatus(vehicle);
  const details = [
    { term: t('fleet.bikeModel'), value: model?.name ?? '' },
    { term: t('fleet.color'), value: vehicle.color },
    { term: t('fleet.odometerKm'), value: t('fleet.odometer', { km: vehicle.odometerKm }) },
    { term: t('fleet.location'), value: location?.name ?? '' },
  ];
  return (
    <Card>
      <dl className={styles.details}>
        {details.map(({ term, value }) => (
          <div key={term} className={styles.detail}>
            <dt>{term}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <SwitchField
        label={t('fleet.inMaintenance')}
        checked={status.inMaintenance}
        disabled={status.isSaving}
        onChange={(event) => status.setInMaintenance(event.target.checked)}
      />
    </Card>
  );
}
