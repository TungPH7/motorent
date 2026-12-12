import type { Photo } from '@motorent/contracts/photos';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { errorMessage } from '~/lib/http/error-message';
import { PHOTOS_QUERY_KEY, photoListKey, usePhotos } from '~/lib/photos/photos-query';
import { photosApi } from '~/lib/photos/photos-api';

/** The public address of a model photo (no expiry; the api logs nothing for public photos). */
export function usePublicPhotoUrl(photo: Photo): string | undefined {
  const view = useQuery({
    queryKey: [...PHOTOS_QUERY_KEY, 'public', photo.id],
    queryFn: () => photosApi.view(photo.id),
    staleTime: Number.POSITIVE_INFINITY,
  });
  return view.data?.url;
}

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
