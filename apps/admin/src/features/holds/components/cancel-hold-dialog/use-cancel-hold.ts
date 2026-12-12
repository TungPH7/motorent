import {
  cancelHoldRequestSchema,
  type CancelHoldRequest,
  type Hold,
} from '@motorent/contracts/holds';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { applyServerErrors } from '~/lib/forms/apply-server-errors';
import { formResolver } from '~/lib/forms/form-resolver';
import { errorMessage } from '~/lib/http/error-message';
import { holdsApi } from '~/lib/holds/holds-api';
import { putHold } from '~/lib/holds/holds-query';

/** Cancels the hold (the reason may stay empty), then back to the list. */
export function useCancelHold(hold: Hold) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const form = useForm<CancelHoldRequest>({
    resolver: formResolver<CancelHoldRequest, CancelHoldRequest>(cancelHoldRequestSchema),
    defaultValues: { reason: '' },
  });
  const mutation = useMutation({
    mutationFn: (body: CancelHoldRequest) => holdsApi.cancel(hold.id, body),
  });
  const onSubmit = form.handleSubmit(async (body) => {
    try {
      const saved = await mutation.mutateAsync(body);
      putHold(queryClient, saved);
      toast.show(t('holds.cancelled', { name: saved.customer.fullName }), 'info');
      await navigate('/holds');
    } catch (error) {
      if (!applyServerErrors(form, error, t)) toast.show(errorMessage(t, error), 'error');
    }
  });
  return { form, onSubmit, isSubmitting: mutation.isPending };
}
