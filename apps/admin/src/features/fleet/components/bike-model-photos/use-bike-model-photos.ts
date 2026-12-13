import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { errorMessage } from '~/lib/http/error-message';
import { photoListKey, usePhotos } from '~/lib/photos/photos-query';
import { photosApi } from '~/lib/photos/photos-api';

/** The photos of a model for the site: the first one shown is its cover; any can be hidden. */
export function useBikeModelPhotos(modelId: string) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  const photos = usePhotos('BIKE_MODEL', modelId);
  const hide = useMutation({
    mutationFn: photosApi.hide,
    onSuccess: () => {
      toast.show(t('fleet.photos.saved'), 'info');
      void queryClient.invalidateQueries({ queryKey: photoListKey('BIKE_MODEL', modelId) });
    },
    onError: (error) => toast.show(errorMessage(t, error), 'error'),
  });
  const list = photos.data?.data ?? [];
  return {
    photos: list,
    coverId: list.find((photo) => !photo.hidden)?.id,
    hide: (id: string) => hide.mutate(id),
    hiding: hide.isPending ? hide.variables : undefined,
  };
}
