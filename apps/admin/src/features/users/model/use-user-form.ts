import { zodResolver } from '@hookform/resolvers/zod';
import {
  createUserRequestSchema,
  updateUserRequestSchema,
  type UserSummary,
} from '@motorent/contracts/users';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import type { z } from 'zod';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { errorMessage } from '~/lib/http/error-message';
import { usersApi } from '../api/users-api';
import { applyServerErrors } from '~/lib/forms/apply-server-errors';
import { USERS_QUERY_KEY } from './users-query';

type CreateInput = z.input<typeof createUserRequestSchema>;
type CreateOutput = z.output<typeof createUserRequestSchema>;
type UpdateInput = z.input<typeof updateUserRequestSchema>;
type UpdateOutput = z.output<typeof updateUserRequestSchema>;

/** After a write: toast, refresh the list, back to it. Errors go under fields or into a toast. */
function useAfterWrite() {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return {
    t,
    succeeded: async (message: string) => {
      toast.show(message, 'info');
      await queryClient.invalidateQueries({ queryKey: USERS_QUERY_KEY });
      await navigate('/users');
    },
    failed: (applied: boolean, error: unknown) => {
      if (!applied) toast.show(errorMessage(t, error), 'error');
    },
  };
}

export function useCreateUserForm() {
  const { t, succeeded, failed } = useAfterWrite();
  const form = useForm<CreateInput, unknown, CreateOutput>({
    resolver: zodResolver(createUserRequestSchema),
    defaultValues: { username: '', displayName: '', password: '', role: 'STAFF' },
  });
  const mutation = useMutation({ mutationFn: usersApi.create });
  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const created = await mutation.mutateAsync(values);
      await succeeded(t('users.created', { name: created.displayName }));
    } catch (error) {
      failed(applyServerErrors(form, error, t), error);
    }
  });
  return { form, onSubmit, isSubmitting: mutation.isPending };
}

export function useEditUserForm(user: UserSummary) {
  const { t, succeeded, failed } = useAfterWrite();
  const form = useForm<UpdateInput, unknown, UpdateOutput>({
    resolver: zodResolver(updateUserRequestSchema),
    values: { displayName: user.displayName, role: user.role, isActive: user.isActive },
  });
  const mutation = useMutation({
    mutationFn: (body: UpdateOutput) => usersApi.update(user.id, body),
  });
  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const updated = await mutation.mutateAsync(values);
      await succeeded(t('users.updated', { name: updated.displayName }));
    } catch (error) {
      failed(applyServerErrors(form, error, t), error);
    }
  });
  return { form, onSubmit, isSubmitting: mutation.isPending };
}
