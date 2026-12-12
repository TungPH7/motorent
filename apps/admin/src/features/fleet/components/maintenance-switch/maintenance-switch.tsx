import type { Vehicle } from '@motorent/contracts/fleet';
import { useTranslations } from 'use-intl';
import { SwitchField } from '~/components/ui/switch-field/switch-field';
import { useTechnicalStatus } from '../../model/use-technical-status';

export interface MaintenanceSwitchProps {
  vehicle: Vehicle;
}

/**
 * "In maintenance", saved the moment it is flipped (spec §6.3.4). Staff and owner share it, and the
 * owner's vehicle form never carries the status, so neither can undo the other's flag.
 */
export function MaintenanceSwitch({ vehicle }: MaintenanceSwitchProps) {
  const t = useTranslations('fleet');
  const status = useTechnicalStatus(vehicle);
  return (
    <SwitchField
      label={t('inMaintenance')}
      checked={status.inMaintenance}
      disabled={status.isSaving}
      onChange={(event) => status.setInMaintenance(event.target.checked)}
    />
  );
}
