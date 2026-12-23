import type { DeliveryRule } from '@motorent/contracts/delivery-fee';
import {
  WEEKDAYS,
  updateShopSettingsRequestSchema,
  type OpeningHours,
  type ShopSettings,
  type UpdateShopSettingsRequest,
} from '@motorent/contracts/settings';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { z } from 'zod';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { applyServerErrors } from '~/lib/forms/apply-server-errors';
import { formResolver, type WithEmptyNumbers } from '~/lib/forms/form-resolver';
import { formatCoordinates } from '~/lib/geo/format-coordinates';
import { parseCoordinates } from '~/lib/geo/parse-coordinates';
import { errorMessage } from '~/lib/http/error-message';
import { settingsApi } from '~/lib/settings/settings-api';
import { defaultOpeningHours } from '~/lib/settings/default-opening-hours';
import { SHOP_SETTINGS_QUERY_KEY } from '~/lib/settings/settings-query';

/** The settings as the form holds them: hours always present, the map point as pasted text, delivery numbers possibly empty. */
export type ShopSettingsFormValues = Omit<
  UpdateShopSettingsRequest,
  'openingHours' | 'delivery' | 'mapPoint'
> & {
  openingHours: OpeningHours;
  /** "lat, lng" as Google Maps copies it; empty for no map. */
  mapPoint: string;
  delivery: WithEmptyNumbers<DeliveryRule>;
};

/** Empty text is no point; text that is not a point is flagged at its field. */
const mapPointTextSchema = z.string().transform((text, ctx) => {
  if (text.trim() === '') return null;
  const point = parseCoordinates(text);
  if (point === null) {
    ctx.addIssue({ code: 'custom', params: { key: 'mapPointFormat' } });
    return z.NEVER;
  }
  return point;
});

const shopSettingsFormSchema = updateShopSettingsRequestSchema.extend({
  mapPoint: mapPointTextSchema,
});

export type ShopSettingsForm = UseFormReturn<
  ShopSettingsFormValues,
  unknown,
  UpdateShopSettingsRequest
>;

/** The fields PUT /settings takes; the chat settings have their own section and route. */
export function toFormValues(settings: ShopSettings): ShopSettingsFormValues {
  return {
    shopName: settings.shopName,
    shortName: settings.shortName,
    phone: settings.phone,
    address: settings.address,
    email: settings.email,
    openingHours: settings.openingHours ?? defaultOpeningHours(),
    mapPoint: settings.mapPoint === null ? '' : formatCoordinates(settings.mapPoint),
    delivery: settings.delivery,
  };
}

/** ADM-SET01: one form over the three cards; saving sends every setting (PUT /settings). */
export function useShopSettingsForm(settings: ShopSettings) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  const values = useMemo(() => toFormValues(settings), [settings]);
  const form: ShopSettingsForm = useForm({
    resolver: formResolver<ShopSettingsFormValues, UpdateShopSettingsRequest>(
      shopSettingsFormSchema,
    ),
    values,
  });
  const mutation = useMutation({
    mutationFn: settingsApi.update,
    onSuccess: (saved) => queryClient.setQueryData(SHOP_SETTINGS_QUERY_KEY, saved),
  });

  const onSubmit = form.handleSubmit(async (body) => {
    try {
      await mutation.mutateAsync(body);
      toast.show(t('settings.saved'), 'info');
    } catch (error) {
      if (!applyServerErrors(form, error, t)) toast.show(errorMessage(t, error), 'error');
    }
  });

  /** Copies Monday's row (open or not, and its hours) to every other day. */
  const applyMondayToAll = () => {
    const [monday] = form.getValues('openingHours');
    if (!monday) return;
    WEEKDAYS.forEach((day, index) => {
      if (index === 0) return;
      form.setValue(`openingHours.${index}`, { ...monday, day }, { shouldDirty: true });
    });
  };

  return { form, onSubmit, isSubmitting: mutation.isPending, applyMondayToAll };
}
