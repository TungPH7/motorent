import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';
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
  const mutation = useMutation({
    mutationFn: ({ item, isActive }: { item: T; isActive: boolean }) => save(item, isActive),
    onSuccess: (saved) => replaceInList(queryClient, listKey, saved),
    onError: (error) => toast.show(errorMessage(t, error), 'error'),
  });
  const savingFor = (item: T) => mutation.isPending && mutation.variables.item.id === item.id;
  return {
    isActive: (item: T) =>
      (savingFor(item) ? mutation.variables?.isActive : undefined) ?? item.isActive,
    isSaving: savingFor,
    toggle: (item: T, isActive: boolean) => mutation.mutate({ item, isActive }),
  };
}
