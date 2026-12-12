import {
  licenseCovers,
  PAYMENT_METHODS,
  updateContractRequestSchema,
  type Contract,
  type PaymentMethod,
  type UpdateContractRequest,
} from '@motorent/contracts/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { useCustomer } from '~/lib/customers/customers-query';
import { applyServerErrors } from '~/lib/forms/apply-server-errors';
import { formResolver } from '~/lib/forms/form-resolver';
import { renameFieldErrors } from '~/lib/forms/rename-field-errors';
import { ApiError } from '~/lib/http/api-error';
import { errorMessage } from '~/lib/http/error-message';
import { contractsApi } from '../../api/contracts-api';
import { contractDetailKey, putContract } from '../../model/contracts-query';

export interface CorrectionFormValues {
  /** When the contract shown was last changed: the api refuses a correction of an older one. */
  updatedAt: string;
  paperRentVnd: number | null;
  paperDeliveryFeeVnd: number | null;
  adjustmentReason: string;
  depositVnd: number | null;
  depositMethod: PaymentMethod;
  paperNumber: string;
  driverIds: string[];
  helmets: number | null;
  raincoats: number | null;
  registrationCopy: boolean;
  pickupOdometerKm: number | null;
  fuelPercent: number;
  note: string;
  unlicensedAcknowledged: boolean;
}

const correctionFormSchema = z
  .object({
    updatedAt: z.string(),
    paperRentVnd: z.number(),
    paperDeliveryFeeVnd: z.number(),
    adjustmentReason: z.string(),
    depositVnd: z.number(),
    depositMethod: z.enum(PAYMENT_METHODS),
    paperNumber: z.string(),
    driverIds: z.array(z.string()),
    helmets: z.number(),
    raincoats: z.number(),
    registrationCopy: z.boolean(),
    pickupOdometerKm: z.number(),
    fuelPercent: z.number(),
    note: z.string(),
    unlicensedAcknowledged: z.boolean(),
  })
  .transform((values) => ({
    updatedAt: values.updatedAt,
    paperRentVnd: values.paperRentVnd,
    paperDeliveryFeeVnd: values.paperDeliveryFeeVnd,
    adjustmentReason: values.adjustmentReason,
    deposit: { amountVnd: values.depositVnd, method: values.depositMethod },
    paperNumber: values.paperNumber,
    driverIds: values.driverIds,
    itemsGiven: {
      helmets: values.helmets,
      raincoats: values.raincoats,
      registrationCopy: values.registrationCopy,
    },
    pickupOdometerKm: values.pickupOdometerKm,
    fuelPercent: values.fuelPercent,
    note: values.note,
    unlicensedAcknowledged: values.unlicensedAcknowledged,
  }))
  .pipe(updateContractRequestSchema);

/** The api's names of the fields that the form names otherwise. */
const FORM_FIELD_OF: Record<string, keyof CorrectionFormValues> = {
  'deposit.amountVnd': 'depositVnd',
  'deposit.method': 'depositMethod',
  'itemsGiven.helmets': 'helmets',
  'itemsGiven.raincoats': 'raincoats',
};

/**
 * Corrects what was mistyped, never the times, the bike or the money; logged by the api. A rider
 * added here without the bike's licence needs the guest's signed undertaking, as at handover.
 */
export function useContractCorrectionForm(contract: Contract, onDone: () => void) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  const customer = useCustomer(contract.customer.id);
  const [initial] = useState<CorrectionFormValues>(() => ({
    updatedAt: contract.updatedAt,
    paperRentVnd: contract.paperRentVnd,
    paperDeliveryFeeVnd: contract.paperDeliveryFeeVnd,
    adjustmentReason: contract.adjustmentReason,
    depositVnd: contract.deposit.amountVnd,
    depositMethod: contract.deposit.method,
    paperNumber: contract.paperNumber,
    driverIds: contract.drivers.map((driver) => driver.id),
    helmets: contract.itemsGiven.helmets,
    raincoats: contract.itemsGiven.raincoats,
    registrationCopy: contract.itemsGiven.registrationCopy,
    pickupOdometerKm: contract.pickupOdometerKm,
    fuelPercent: contract.fuelPercent,
    note: contract.note,
    unlicensedAcknowledged: false,
  }));
  const form = useForm<CorrectionFormValues, unknown, UpdateContractRequest>({
    resolver: formResolver<CorrectionFormValues, UpdateContractRequest>(correctionFormSchema),
    defaultValues: initial,
  });
  const mutation = useMutation({
    mutationFn: (body: UpdateContractRequest) => contractsApi.update(contract.id, body),
  });
  const driverIds = useWatch({ control: form.control, name: 'driverIds' });
  const onPaper = new Set(contract.drivers.map((driver) => driver.id));
  const lacking = (customer.data?.drivers ?? []).filter(
    (driver) =>
      driverIds.includes(driver.id) &&
      !onPaper.has(driver.id) &&
      !licenseCovers(driver.licenseClass, contract.vehicle.licenseClass),
  );
  const onSubmit = form.handleSubmit(async (body) => {
    if (lacking.length > 0 && !body.unlicensedAcknowledged) {
      form.setError('unlicensedAcknowledged', {
        type: 'manual',
        message: t('contracts.unlicensedRequired'),
      });
      return;
    }
    try {
      putContract(queryClient, await mutation.mutateAsync(body));
      toast.show(t('contracts.page.corrected'), 'info');
      onDone();
    } catch (error) {
      if (!applyServerErrors(form, renameFieldErrors(error, FORM_FIELD_OF), t)) {
        toast.show(errorMessage(t, error), 'error');
      }
      // Changed elsewhere since the form opened: read it again, and correct from there.
      if (error instanceof ApiError && error.code === 'CONTRACT_CHANGED') {
        await queryClient.invalidateQueries({ queryKey: contractDetailKey(contract.id) });
        onDone();
      }
    }
  });
  const fuelPercent = useWatch({ control: form.control, name: 'fuelPercent' });
  return {
    form,
    customer: customer.data,
    lacking,
    fuelText: t(`contracts.fuelLevels.${fuelPercent}`),
    onSubmit,
    isSubmitting: mutation.isPending,
  };
}
