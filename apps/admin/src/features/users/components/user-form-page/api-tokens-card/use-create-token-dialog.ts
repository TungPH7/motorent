import {
  createApiTokenRequestSchema,
  type CreateApiTokenRequest,
} from '@motorent/contracts/api-tokens';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { applyServerErrors } from '~/lib/forms/apply-server-errors';
import { formResolver } from '~/lib/forms/form-resolver';
import { errorMessage } from '~/lib/http/error-message';
import { useCreateApiToken } from '~/lib/users/api-tokens-query';

/**
 * Creates a token and keeps the secret in this hook's state only. The dialog is mounted only while
 * open, so closing it (or leaving the page) drops the secret; it never enters the query cache.
 */
export function useCreateTokenDialog(userId: string) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const [secret, setSecret] = useState<string | null>(null);
  const form = useForm<CreateApiTokenRequest>({
    resolver: formResolver<CreateApiTokenRequest, CreateApiTokenRequest>(
      createApiTokenRequestSchema,
    ),
    defaultValues: { name: '' },
  });
  const mutation = useCreateApiToken(userId);
  const onSubmit = form.handleSubmit(async (body) => {
    try {
      const created = await mutation.mutateAsync(body);
      setSecret(created.token);
    } catch (error) {
      if (!applyServerErrors(form, error, t)) toast.show(errorMessage(t, error), 'error');
    }
  });
  const copy = async () => {
    if (secret === null) return;
    try {
      await navigator.clipboard.writeText(secret);
      toast.show(t('users.apiTokens.copied'), 'info');
    } catch {
      toast.show(t('users.apiTokens.copyFailed'), 'error');
    }
  };
  return {
    form,
    onSubmit,
    isSubmitting: mutation.isPending,
    secret,
    copy,
  };
}
