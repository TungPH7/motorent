import { priceAdjustments } from '@motorent/contracts/contracts';
import type { BikeModel, Vehicle } from '@motorent/contracts/fleet';
import { useRef, type ChangeEvent } from 'react';
import { useWatch } from 'react-hook-form';
import { energyLabelKey } from '~/lib/rental/energy-label';
import type { Quote } from '~/components/rental/quote-panel/use-quote';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import type { ContractForm } from '../../model/use-contract-form';

/** What the contract form shows around its fields: bike names, the differences, the gauge. */
export function useContractFormView(
  form: ContractForm,
  vehicles: readonly Vehicle[],
  bikeModels: readonly BikeModel[],
  model: BikeModel | undefined,
  quote: Quote | null,
) {
  const t = useDynamicTranslations();
  const [vehicleId, deliveryOn, paperRent, paperFee, fuelPercent, foreignOn] = useWatch({
    control: form.control,
    name: [
      'vehicleId',
      'deliveryOn',
      'paperRentVnd',
      'paperDeliveryFeeVnd',
      'fuelPercent',
      'foreignOn',
    ],
  });
  const chosenVehicle = useRef(vehicleId);
  const locationOf = (id: string) => vehicles.find((vehicle) => vehicle.id === id)?.locationId;

  /** An estimate is from the vehicle's location: another location needs a new one. */
  const onVehicleChange = (event: ChangeEvent<HTMLSelectElement>) => {
    if (locationOf(chosenVehicle.current) !== locationOf(event.target.value)) {
      form.setValue('delivery.estimateId', null);
      form.setValue('delivery.routedMeters', null);
    }
    chosenVehicle.current = event.target.value;
  };

  const listedFee = deliveryOn ? quote?.deliveryFeeVnd : 0;
  const adjustments =
    quote === null || paperRent === null || listedFee === undefined || listedFee === null
      ? []
      : priceAdjustments(
          { rentVnd: quote.rent.totalVnd, deliveryFeeVnd: listedFee },
          { rentVnd: paperRent, deliveryFeeVnd: deliveryOn ? (paperFee ?? listedFee) : 0 },
        );
  const kinds = new Set(adjustments.map((adjustment) => adjustment.kind));
  const reasonKey =
    kinds.size > 1 ? 'reasonBoth' : kinds.has('SURCHARGE') ? 'reasonSurcharge' : 'reasonDiscount';

  return {
    vehicleOptions: vehicles.map((vehicle) => {
      const model = bikeModels.find((item) => item.id === vehicle.bikeModelId)?.name;
      const bike =
        model === undefined
          ? vehicle.plate
          : t('contracts.vehicleOption', { plate: vehicle.plate, model });
      const label =
        vehicle.technicalStatus === 'IN_MAINTENANCE'
          ? t('contracts.vehicleInMaintenance', { bike, status: t('holds.inMaintenance') })
          : bike;
      return { id: vehicle.id, label };
    }),
    locationId: locationOf(vehicleId) ?? null,
    onVehicleChange,
    deliveryOn,
    foreignOn,
    adjustmentLines: adjustments.map((adjustment) =>
      t('contracts.adjustment', {
        kind: adjustment.kind,
        amount: adjustment.amountVnd,
        line: adjustment.line,
      }),
    ),
    reasonLabel: t(`contracts.${reasonKey}`),
    fuelLabel: t(energyLabelKey(model?.type)),
    fuelText: t(`contracts.fuelLevels.${fuelPercent}`),
  };
}
