import {
  acknowledgeAlertRequestSchema,
  type AcknowledgeAlertRequest,
} from '@motorent/contracts/alerts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { applyServerErrors } from '~/lib/forms/apply-server-errors';
import { formResolver } from '~/lib/forms/form-resolver';
import { errorMessage } from '~/lib/http/error-message';
import { homeApi } from '../../api/home-api';
import { ALERTS_KEY } from '../../model/home-query';

/** "Đã xem" on a km mismatch: a note is required, then the alerts are read again. */
export function useAcknowledge(subjectId: string, onDone: () => void) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  const form = useForm<AcknowledgeAlertRequest>({
    resolver: formResolver<AcknowledgeAlertRequest, AcknowledgeAlertRequest>(
      acknowledgeAlertRequestSchema,
    ),
    defaultValues: { kind: 'ODOMETER_MISMATCH', subjectId, note: '' },
  });
  const mutation = useMutation({ mutationFn: homeApi.acknowledge });
  const onSubmit = form.handleSubmit(async (body) => {
    try {
      await mutation.mutateAsync(body);
      await queryClient.invalidateQueries({ queryKey: ALERTS_KEY });
      toast.show(t('home.alerts.seenDone'), 'info');
      onDone();
    } catch (error) {
      if (!applyServerErrors(form, error, t)) toast.show(errorMessage(t, error), 'error');
    }
  });
  return { form, onSubmit, isSubmitting: mutation.isPending };
}
