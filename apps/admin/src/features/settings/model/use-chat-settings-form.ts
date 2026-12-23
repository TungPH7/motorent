import {
  updateChatSettingsRequestSchema,
  type ChatSettingsInput,
  type ShopSettings,
  type UpdateChatSettingsRequest,
} from '@motorent/contracts/settings';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { z } from 'zod';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { applyServerErrors } from '~/lib/forms/apply-server-errors';
import { formResolver } from '~/lib/forms/form-resolver';
import { errorMessage } from '~/lib/http/error-message';
import { settingsApi } from '~/lib/settings/settings-api';
import { SHOP_SETTINGS_QUERY_KEY } from '~/lib/settings/settings-query';

/** The chat settings as the form holds them: the Google rating as two possibly empty numbers. */
export type ChatSettingsFormValues = Omit<ChatSettingsInput, 'googleRating'> & {
  googleStars: number | null;
  googleReviewCount: number | null;
};

export type ChatSettingsForm = UseFormReturn<
  ChatSettingsFormValues,
  unknown,
  UpdateChatSettingsRequest
>;

/** The request's names of the rating fields that the form names otherwise. */
const FORM_FIELD_OF: Record<string, string> = {
  'googleRating.stars': 'googleStars',
  'googleRating.reviewCount': 'googleReviewCount',
};

/** Both numbers or neither: the one left empty is flagged, and both empty is no rating. */
const chatSettingsFormSchema = updateChatSettingsRequestSchema
  .omit({ googleRating: true })
  .extend({ googleStars: z.number().nullable(), googleReviewCount: z.number().nullable() })
  .superRefine((values, ctx) => {
    if (values.googleStars !== null && values.googleReviewCount === null) {
      ctx.addIssue({ code: 'custom', path: ['googleReviewCount'], params: { key: 'required' } });
    }
    if (values.googleStars === null && values.googleReviewCount !== null) {
      ctx.addIssue({ code: 'custom', path: ['googleStars'], params: { key: 'required' } });
    }
  })
  .transform(({ googleStars, googleReviewCount, ...rest }) => ({
    ...rest,
    googleRating:
      googleStars === null || googleReviewCount === null
        ? null
        : { stars: googleStars, reviewCount: googleReviewCount },
  }))
  .pipe(updateChatSettingsRequestSchema);

/** ADM-SET05: every chat app, each language's second app, the review link and rating, saved together (PUT /settings/chat). */
export function useChatSettingsForm(settings: ShopSettings) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  const values = useMemo<ChatSettingsFormValues>(
    () => ({
      chatChannels: settings.chatChannels,
      secondApps: settings.secondApps,
      googleReviewUrl: settings.googleReviewUrl,
      googleStars: settings.googleRating?.stars ?? null,
      googleReviewCount: settings.googleRating?.reviewCount ?? null,
    }),
    [settings],
  );
  const form: ChatSettingsForm = useForm({
    resolver: formResolver<ChatSettingsFormValues, UpdateChatSettingsRequest>(
      chatSettingsFormSchema,
      FORM_FIELD_OF,
    ),
    values,
  });
  const mutation = useMutation({
    mutationFn: settingsApi.updateChat,
    onSuccess: (saved) => queryClient.setQueryData(SHOP_SETTINGS_QUERY_KEY, saved),
  });
  const onSubmit = form.handleSubmit(async (body) => {
    try {
      await mutation.mutateAsync(body);
      toast.show(t('chat.saved'), 'info');
    } catch (error) {
      if (!applyServerErrors(form, error, t)) toast.show(errorMessage(t, error), 'error');
    }
  });
  return { form, onSubmit, isSubmitting: mutation.isPending };
}
