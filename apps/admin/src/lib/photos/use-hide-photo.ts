import type { PhotoOwnerType } from '@motorent/contracts/photos';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { errorMessage } from '~/lib/http/error-message';
import { photosApi } from './photos-api';
import { photoListKey } from './photos-query';

/** Takes a photo off the site, then reloads its owner's photos; `savedKey` is what it then says. */
export function useHidePhoto(ownerType: PhotoOwnerType, ownerId: string, savedKey: string) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  const hide = useMutation({
    mutationFn: photosApi.hide,
    onSuccess: () => {
      toast.show(t(savedKey), 'info');
      void queryClient.invalidateQueries({ queryKey: photoListKey(ownerType, ownerId) });
    },
    onError: (error) => toast.show(errorMessage(t, error), 'error'),
  });
  return {
    hide: (id: string) => hide.mutate(id),
    hiding: hide.isPending ? hide.variables : undefined,
  };
}
