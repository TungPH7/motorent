import { METERS_PER_KM } from '@motorent/contracts/delivery-fee';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { useWatch } from 'react-hook-form';
import { useFormatter } from 'use-intl';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { errorMessage } from '~/lib/http/error-message';
import { deliveryApi } from '~/lib/delivery/delivery-api';
import type { RentalForm } from '~/lib/rental/rental-form';

/** Decimals of a distance typed in km (stored in metres, as the settings keep them). */
export const DISTANCE_KM_DECIMALS = 1;

/**
 * Delivery address and distance. "Work out the distance" asks the service once, when pressed; the
 * answer fills the km and is cited by the hold or contract, until the address changes. Without an answer
 * staff type the km themselves.
 */
export function useDeliveryFields(form: RentalForm, locationId: string | null) {
  const t = useDynamicTranslations();
  const format = useFormatter();
  const [deliveryOn, address, distanceMeters, estimateId, routedMeters] = useWatch({
    control: form.control,
    name: [
      'deliveryOn',
      'delivery.address',
      'delivery.distanceMeters',
      'delivery.estimateId',
      'delivery.routedMeters',
    ],
  });
  const mutation = useMutation({ mutationFn: deliveryApi.estimate });
  /** Counts the estimates asked; an answer to an older one (address or location changed since) is dropped. */
  const asked = useRef(0);
  useEffect(() => {
    asked.current += 1;
  }, [locationId]);

  const forgetEstimate = () => {
    asked.current += 1;
    form.setValue('delivery.estimateId', null);
    form.setValue('delivery.routedMeters', null);
    mutation.reset();
  };

  const estimate = async () => {
    if (locationId === null) return;
    asked.current += 1;
    const ticket = asked.current;
    try {
      const result = await mutation.mutateAsync({ locationId, address });
      if (ticket !== asked.current) return;
      form.setValue('delivery.distanceMeters', result.distanceMeters, { shouldDirty: true });
      form.setValue('delivery.estimateId', result.id);
      form.setValue('delivery.routedMeters', result.distanceMeters);
      form.clearErrors('delivery.distanceMeters');
    } catch {
      // Shown under the button from the mutation's error; staff type the km instead.
    }
  };

  const typedOver = estimateId !== null && routedMeters !== null && distanceMeters !== routedMeters;
  return {
    deliveryOn,
    canEstimate: locationId !== null && address.trim() !== '',
    estimate: () => void estimate(),
    isEstimating: mutation.isPending,
    estimateError: mutation.isError ? errorMessage(t, mutation.error) : null,
    forgetEstimate,
    manualNote: typedOver
      ? t('holds.manualDistance', {
          km: format.number(routedMeters / METERS_PER_KM, {
            maximumFractionDigits: DISTANCE_KM_DECIMALS,
          }),
        })
      : null,
  };
}
