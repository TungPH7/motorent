import { bikeColorSchema } from '@motorent/contracts/bike-colors';
import type { Photo, PhotoListResponse } from '@motorent/contracts/photos';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { errorMessage } from '~/lib/http/error-message';
import { photosApi } from '~/lib/photos/photos-api';
import { photoListKey } from '~/lib/photos/photos-query';

/**
 * The colour a model photo shows, saved as soon as it is chosen. The choice stays on screen while
 * it is saved; when saving fails the saved colour comes back and a toast says why.
 */
export function usePhotoColor(photo: Photo) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  const save = useMutation({
    // Choices made quickly one after another reach the api in that order.
    scope: { id: `photo-color-${photo.id}` },
    mutationFn: (value: string) =>
      photosApi.setColor(photo.id, {
        color: value === '' ? null : bikeColorSchema.parse(value),
      }),
    onSuccess: (saved) => {
      queryClient.setQueryData<PhotoListResponse>(
        photoListKey(saved.ownerType, saved.ownerId),
        (list) => list && { data: list.data.map((each) => (each.id === saved.id ? saved : each)) },
      );
    },
    onError: (error) => toast.show(errorMessage(t, error), 'error'),
  });
  return {
    value: save.isPending ? save.variables : (photo.color ?? ''),
    choose: (value: string) => save.mutate(value),
  };
}
