import {
  updateContractRequestSchema,
  type Contract,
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
import { errorMessage } from '~/lib/http/error-message';
import { contractsApi } from '../../api/contracts-api';
import { putContract } from '../../model/contracts-query';

export interface CorrectionFormValues {
  paperNumber: string;
  driverIds: string[];
  helmets: number | null;
  raincoats: number | null;
  registrationCopy: boolean;
  pickupOdometerKm: number | null;
  fuelPercent: number;
  note: string;
}

const correctionFormSchema = z
  .object({
    paperNumber: z.string(),
    driverIds: z.array(z.string()),
    helmets: z.number(),
    raincoats: z.number(),
    registrationCopy: z.boolean(),
    pickupOdometerKm: z.number(),
    fuelPercent: z.number(),
    note: z.string(),
  })
  .transform((values) => ({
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
  }))
  .pipe(updateContractRequestSchema);

/** The api's names of the fields that the form names otherwise. */
const FORM_FIELD_OF: Record<string, keyof CorrectionFormValues> = {
  'itemsGiven.helmets': 'helmets',
  'itemsGiven.raincoats': 'raincoats',
};

/** Corrects what was mistyped, never the times, the bike or the money; logged by the api. */
export function useContractCorrectionForm(contract: Contract, onDone: () => void) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  const customer = useCustomer(contract.customer.id);
  const [initial] = useState<CorrectionFormValues>(() => ({
    paperNumber: contract.paperNumber,
    driverIds: contract.drivers.map((driver) => driver.id),
    helmets: contract.itemsGiven.helmets,
    raincoats: contract.itemsGiven.raincoats,
    registrationCopy: contract.itemsGiven.registrationCopy,
    pickupOdometerKm: contract.pickupOdometerKm,
    fuelPercent: contract.fuelPercent,
    note: contract.note,
  }));
  const form = useForm<CorrectionFormValues, unknown, UpdateContractRequest>({
    resolver: formResolver<CorrectionFormValues, UpdateContractRequest>(correctionFormSchema),
    defaultValues: initial,
  });
  const mutation = useMutation({
    mutationFn: (body: UpdateContractRequest) => contractsApi.update(contract.id, body),
  });
  const onSubmit = form.handleSubmit(async (body) => {
    try {
      putContract(queryClient, await mutation.mutateAsync(body));
      toast.show(t('contracts.page.corrected'), 'info');
      onDone();
    } catch (error) {
      if (!applyServerErrors(form, renameFieldErrors(error, FORM_FIELD_OF), t)) {
        toast.show(errorMessage(t, error), 'error');
      }
    }
  });
  const fuelPercent = useWatch({ control: form.control, name: 'fuelPercent' });
  return {
    form,
    customer: customer.data,
    fuelText: t(`contracts.fuelLevels.${fuelPercent}`),
    onSubmit,
    isSubmitting: mutation.isPending,
  };
}
