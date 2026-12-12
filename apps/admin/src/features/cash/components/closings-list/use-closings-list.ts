import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { errorMessage } from '~/lib/http/error-message';
import { cashApi } from '../../api/cash-api';
import { refreshCash, useCashClosings } from '../../model/cash-query';
import { useCashFormat } from '../../model/use-cash-format';

/**
 * Closings, newest first: staff see theirs, the owner everyone's and confirms them, with what each
 * drawer should have held and the foreign cash to find in it.
 */
export function useClosingsList() {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  const query = useCashClosings();
  const confirm = useMutation({
    mutationFn: cashApi.confirm,
    onSuccess: () => refreshCash(queryClient),
    onError: (error) => toast.show(errorMessage(t, error), 'error'),
  });
  return {
    closings: query.data?.data ?? [],
    isLoading: query.isPending,
    confirm: (id: string) => confirm.mutate(id),
    confirmingId: confirm.isPending ? confirm.variables : null,
    ...useCashFormat(),
  };
}
