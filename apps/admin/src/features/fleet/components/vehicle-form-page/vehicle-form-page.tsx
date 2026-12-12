import { Link } from 'react-router';
import { useTranslations } from 'use-intl';
import { PageHeader } from '~/components/ui/page-header/page-header';
import { VehicleForm } from './vehicle-form';
import styles from './vehicle-form-page.module.css';
import { VehicleView } from './vehicle-view';
import { useVehicleFormPage } from './use-vehicle-form-page';

/** ADM-FLEET03: add or edit a vehicle (owner); see it and flag maintenance (staff). */
export function VehicleFormPage() {
  const t = useTranslations();
  const { mode, isOwner, vehicle, model, location, choices, isLoading } = useVehicleFormPage();
  const title =
    !isOwner && vehicle
      ? vehicle.plate
      : t(mode === 'create' ? 'fleet.createVehicleTitle' : 'fleet.editVehicleTitle');
  const missing =
    choices && mode === 'create'
      ? choices.locations.length === 0
        ? { text: t('fleet.addLocationFirst'), to: '/settings/locations', link: t('locations.add') }
        : choices.models.length === 0
          ? { text: t('fleet.addModelFirst'), to: '/fleet/models/new', link: t('fleet.addModel') }
          : null
      : null;
  return (
    <section className={styles.page}>
      <PageHeader title={title} back={{ to: '/fleet', label: t('fleet.back') }} />
      {isLoading && <p role="status">{t('common.loading')}</p>}
      {mode === 'edit' && !isLoading && !vehicle && (
        <p role="alert">{t('fleet.vehicleNotFound')}</p>
      )}
      {missing && (
        <p role="alert" className={styles.missing}>
          {missing.text} <Link to={missing.to}>{missing.link}</Link>
        </p>
      )}
      {!isOwner && vehicle && <VehicleView vehicle={vehicle} model={model} location={location} />}
      {isOwner && choices && !missing && (mode === 'create' || vehicle) && (
        <VehicleForm key={vehicle?.id ?? 'new'} vehicle={vehicle} choices={choices} />
      )}
    </section>
  );
}
