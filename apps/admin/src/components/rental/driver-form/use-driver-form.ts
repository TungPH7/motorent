import {
  createDriverRequestSchema,
  type CreateDriverRequest,
  type CustomerDetail,
  type Driver,
} from '@motorent/contracts/customers';
import type { LicenseClass } from '@motorent/contracts/fleet';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm, useWatch, type UseFormReturn } from 'react-hook-form';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { customerDetailKey } from '~/lib/customers/customers-query';
import { applyServerErrors } from '~/lib/forms/apply-server-errors';
import { formResolver } from '~/lib/forms/form-resolver';
import { errorMessage } from '~/lib/http/error-message';
import { withoutKeys } from '~/lib/object/without-keys';
import { driversApi } from '~/lib/customers/drivers-api';

export type DriverFormValues = CreateDriverRequest;
export type DriverForm = UseFormReturn<DriverFormValues, unknown, CreateDriverRequest>;

/** What the driver form edits: a new driver (maybe the guest themself) or one already kept. */
export type DriverDraft =
  { mode: 'create'; values: DriverFormValues } | { mode: 'edit'; driver: Driver };

export const newDriver = (fullName = ''): DriverFormValues => ({
  fullName,
  licenseClass: 'NONE',
  licenseNumber: null,
  licenseIssuedOn: null,
});

/** Saves a driver of `customerId`, puts it in the customer's cached detail, then `onDone`. */
export function useDriverForm(customerId: string, draft: DriverDraft, onDone: () => void) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  const form: DriverForm = useForm({
    resolver: formResolver<DriverFormValues, CreateDriverRequest>(createDriverRequestSchema),
    defaultValues:
      draft.mode === 'create'
        ? draft.values
        : withoutKeys(draft.driver, 'id', 'customerId', 'createdAt', 'updatedAt'),
  });
  const licenseClass = useWatch({ control: form.control, name: 'licenseClass' });
  const mutation = useMutation({
    mutationFn: (body: CreateDriverRequest) =>
      draft.mode === 'edit'
        ? driversApi.update(draft.driver.id, body)
        : driversApi.create(customerId, body),
  });

  /** A driver without a licence has no licence number or date: they go with the class. */
  const chooseClass = (licenseClass: LicenseClass) => {
    form.setValue('licenseClass', licenseClass, { shouldDirty: true });
    if (licenseClass === 'NONE') {
      form.setValue('licenseNumber', null);
      form.setValue('licenseIssuedOn', null);
    }
  };

  const onSubmit = form.handleSubmit(async (body) => {
    try {
      const saved = await mutation.mutateAsync(body);
      queryClient.setQueryData<CustomerDetail>(customerDetailKey(customerId), (old) =>
        old
          ? {
              ...old,
              drivers: old.drivers.some((driver) => driver.id === saved.id)
                ? old.drivers.map((driver) => (driver.id === saved.id ? saved : driver))
                : [...old.drivers, saved],
            }
          : old,
      );
      toast.show(t('drivers.saved', { name: saved.fullName }), 'info');
      onDone();
    } catch (error) {
      if (!applyServerErrors(form, error, t)) toast.show(errorMessage(t, error), 'error');
    }
  });

  return {
    form,
    onSubmit,
    chooseClass,
    licensed: licenseClass !== 'NONE',
    isSubmitting: mutation.isPending,
  };
}
