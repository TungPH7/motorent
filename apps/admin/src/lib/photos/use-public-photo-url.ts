import type { Photo } from '@motorent/contracts/photos';
import { useQuery } from '@tanstack/react-query';
import { PHOTOS_QUERY_KEY } from './photos-query';
import { photosApi } from './photos-api';

/**
 * The public address of a photo the site shows (a model photo, the shop's WeChat QR): no expiry,
 * and the api logs nothing for public photos.
 */
export function usePublicPhotoUrl(photo: Photo): string | undefined {
  const view = useQuery({
    queryKey: [...PHOTOS_QUERY_KEY, 'public', photo.id],
    queryFn: () => photosApi.view(photo.id),
    staleTime: Number.POSITIVE_INFINITY,
  });
  return view.data?.url;
}
