import type { BikeModel, Vehicle } from '@motorent/contracts/fleet';
import type { Hold } from '@motorent/contracts/holds';
import type { ShopSettings } from '@motorent/contracts/settings';
import { useRef, useState, type ChangeEvent } from 'react';
import { useWatch } from 'react-hook-form';
import { useTranslations } from 'use-intl';
import { useQuote } from '~/components/rental/quote-panel/use-quote';
import { asRentalForm } from '~/lib/rental/rental-form';
import type { HoldForm } from '../../model/use-hold-form';

/** What the hold form shows around its fields: vehicle names, the quote, the cancel dialog. */
export function useHoldFormView(
  form: HoldForm,
  hold: Hold | undefined,
  vehicles: readonly Vehicle[],
  bikeModels: readonly BikeModel[],
  settings: ShopSettings,
) {
  const t = useTranslations('holds');
  const [cancelOpen, setCancelOpen] = useState(false);
  const vehicleId = useWatch({ control: form.control, name: 'vehicleId' });
  const chosenVehicle = useRef(vehicleId);
  const quote = useQuote(asRentalForm(form), vehicles, bikeModels, settings.delivery);
  const locationOf = (id: string) => vehicles.find((vehicle) => vehicle.id === id)?.locationId;

  /** An estimate is from the vehicle's location: another location needs a new one. */
  const onVehicleChange = (event: ChangeEvent<HTMLSelectElement>) => {
    if (locationOf(chosenVehicle.current) !== locationOf(event.target.value)) {
      form.setValue('delivery.estimateId', null);
      form.setValue('delivery.routedMeters', null);
    }
    chosenVehicle.current = event.target.value;
  };

  return {
    closed: hold !== undefined && hold.status !== 'HELD',
    vehicleOptions: vehicles.map((vehicle) => {
      const model = bikeModels.find((item) => item.id === vehicle.bikeModelId)?.name;
      const parts = [vehicle.plate, model];
      if (vehicle.technicalStatus === 'IN_MAINTENANCE') parts.push(t('inMaintenance'));
      return { id: vehicle.id, label: parts.filter(Boolean).join(' · ') };
    }),
    locationId: locationOf(vehicleId) ?? null,
    onVehicleChange,
    quote,
    cancelOpen,
    openCancel: () => setCancelOpen(true),
    closeCancel: () => setCancelOpen(false),
  };
}
