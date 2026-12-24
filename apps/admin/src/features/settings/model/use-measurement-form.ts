import {
  measurementSettingsSchema,
  type MeasurementSettings,
} from '@motorent/contracts/measurement';
import type { ShopSettings } from '@motorent/contracts/settings';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { applyServerErrors } from '~/lib/forms/apply-server-errors';
import { formResolver } from '~/lib/forms/form-resolver';
import { errorMessage } from '~/lib/http/error-message';
import { settingsApi } from '~/lib/settings/settings-api';
import { SHOP_SETTINGS_QUERY_KEY } from '~/lib/settings/settings-query';

/** The ids as the inputs hold them: an empty string for an id that is switched off. */
export type MeasurementFormValues = { [K in keyof MeasurementSettings]: string };

export type MeasurementForm = UseFormReturn<MeasurementFormValues, unknown, MeasurementSettings>;

/** ADM-SET07: the GA4, Google Ads and Naver ids saved together (PUT /settings/measurement). */
export function useMeasurementForm(settings: ShopSettings) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  const values = useMemo<MeasurementFormValues>(
    () => ({
      ga4Id: settings.measurement.ga4Id ?? '',
      adsId: settings.measurement.adsId ?? '',
      adsChatLabel: settings.measurement.adsChatLabel ?? '',
      adsCallLabel: settings.measurement.adsCallLabel ?? '',
      naverVerification: settings.measurement.naverVerification ?? '',
    }),
    [settings],
  );
  const form: MeasurementForm = useForm({
    resolver: formResolver<MeasurementFormValues, MeasurementSettings>(measurementSettingsSchema),
    values,
  });
  const mutation = useMutation({
    mutationFn: settingsApi.updateMeasurement,
    onSuccess: (saved) => queryClient.setQueryData(SHOP_SETTINGS_QUERY_KEY, saved),
  });
  const onSubmit = form.handleSubmit(async (body) => {
    try {
      await mutation.mutateAsync(body);
      toast.show(t('measurement.saved'), 'info');
    } catch (error) {
      if (!applyServerErrors(form, error, t)) toast.show(errorMessage(t, error), 'error');
    }
  });
  return { form, onSubmit, isSubmitting: mutation.isPending };
}
