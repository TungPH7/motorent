import type { PhotoOwnerType } from '@motorent/contracts/photos';
import { useQuery, type QueryClient } from '@tanstack/react-query';
import { CONTRACTS_QUERY_KEY } from '~/lib/contracts/contracts-keys';
import { CALENDAR_QUERY_KEY } from '~/lib/holds/schedule-cache';
import { photosApi } from './photos-api';

export const PHOTOS_QUERY_KEY = ['photos'] as const;

export const photoListKey = (ownerType: PhotoOwnerType, ownerId: string) =>
  [...PHOTOS_QUERY_KEY, ownerType, ownerId] as const;

export function usePhotos(ownerType: PhotoOwnerType, ownerId: string) {
  return useQuery({
    queryKey: photoListKey(ownerType, ownerId),
    queryFn: () => photosApi.list(ownerType, ownerId),
  });
}

/** A photo reached the api: whatever shows its owner (photos, contract, list, calendar) reloads. */
export async function afterPhotoSent(client: QueryClient, ownerId: string): Promise<void> {
  await Promise.all([
    client.invalidateQueries({ predicate: (query) => query.queryKey.includes(ownerId) }),
    client.invalidateQueries({ queryKey: CONTRACTS_QUERY_KEY }),
    client.invalidateQueries({ queryKey: CALENDAR_QUERY_KEY }),
  ]);
}
