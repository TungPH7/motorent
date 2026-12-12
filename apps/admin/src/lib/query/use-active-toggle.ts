import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { useState } from 'react';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { errorMessage } from '~/lib/http/error-message';
import { replaceInList } from './list-cache';

interface Toggleable {
  id: string;
  isActive: boolean;
}

/**
 * The "in use" switch of a list row: saves at once; while saving it shows the new position, and if
 * the api refuses (IN_USE…) it returns to the saved one and the reason appears in a toast.
 */
export function useActiveToggle<T extends Toggleable>(
  listKey: QueryKey,
  save: (item: T, isActive: boolean) => Promise<T>,
) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  // Set in the tap itself: the mutation turns pending a tick later, and until then the switch
  // would snap back to the saved state.
  const [requested, setRequested] = useState<{ id: string; isActive: boolean } | null>(null);
  const mutation = useMutation({
    mutationFn: ({ item, isActive }: { item: T; isActive: boolean }) => save(item, isActive),
    onSuccess: (saved) => replaceInList(queryClient, listKey, saved),
    onError: (error) => toast.show(errorMessage(t, error), 'error'),
    onSettled: () => setRequested(null),
  });
  const requestFor = (item: T) => (requested?.id === item.id ? requested : null);
  return {
    isActive: (item: T) => requestFor(item)?.isActive ?? item.isActive,
    isSaving: (item: T) => requestFor(item) !== null,
    toggle: (item: T, isActive: boolean) => {
      setRequested({ id: item.id, isActive });
      mutation.mutate({ item, isActive });
    },
  };
}
