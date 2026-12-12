import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useFormatter } from 'use-intl';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { SHORT_DATE_TIME } from '~/lib/format/date-time-formats';
import { errorMessage } from '~/lib/http/error-message';
import { cashApi } from '../../api/cash-api';
import { refreshCash, useCashClosings } from '../../model/cash-query';

/** Closings, newest first: staff see theirs, the owner everyone's and confirms them. */
export function useClosingsList() {
  const t = useDynamicTranslations();
  const format = useFormatter();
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
    when: (iso: string) => format.dateTime(new Date(iso), SHORT_DATE_TIME),
    confirm: (id: string) => confirm.mutate(id),
    confirmingId: confirm.isPending ? confirm.variables : null,
  };
}
