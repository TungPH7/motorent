import { zodResolver } from '@hookform/resolvers/zod';
import { resetPasswordRequestSchema, type UserSummary } from '@motorent/contracts/users';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { errorMessage } from '~/lib/http/error-message';
import { usersApi } from '../api/users-api';
import { applyServerErrors } from '~/lib/forms/apply-server-errors';

type ResetInput = z.input<typeof resetPasswordRequestSchema>;
type ResetOutput = z.output<typeof resetPasswordRequestSchema>;

/** Sets a new password for an account; the api signs it out everywhere. */
export function useResetPasswordForm(user: UserSummary) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const form = useForm<ResetInput, unknown, ResetOutput>({
    resolver: zodResolver(resetPasswordRequestSchema),
    defaultValues: { password: '' },
  });
  const mutation = useMutation({
    mutationFn: (password: string) => usersApi.resetPassword(user.id, password),
  });
  const onSubmit = form.handleSubmit(async ({ password }) => {
    try {
      await mutation.mutateAsync(password);
      form.reset();
      toast.show(t('users.passwordReset', { name: user.displayName }), 'info');
    } catch (error) {
      if (!applyServerErrors(form, error, t)) toast.show(errorMessage(t, error), 'error');
    }
  });
  return { form, onSubmit, isSubmitting: mutation.isPending };
}
