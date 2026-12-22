import {
  updateChatSettingsRequestSchema,
  type ChatSettingsInput,
  type ShopSettings,
  type UpdateChatSettingsRequest,
} from '@motorent/contracts/settings';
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

export type ChatSettingsForm = UseFormReturn<ChatSettingsInput, unknown, UpdateChatSettingsRequest>;

/** ADM-SET05: every chat app, each language's second app and the review link, saved together (PUT /settings/chat). */
export function useChatSettingsForm(settings: ShopSettings) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  const values = useMemo<ChatSettingsInput>(
    () => ({
      chatChannels: settings.chatChannels,
      secondApps: settings.secondApps,
      googleReviewUrl: settings.googleReviewUrl,
    }),
    [settings],
  );
  const form: ChatSettingsForm = useForm({
    resolver: formResolver<ChatSettingsInput, UpdateChatSettingsRequest>(
      updateChatSettingsRequestSchema,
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
