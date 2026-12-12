import {
  photoListResponseSchema,
  photoSchema,
  photoViewSchema,
  type Photo,
  type PhotoListResponse,
  type PhotoOwnerType,
  type PhotoView,
} from '@motorent/contracts/photos';
import { apiFetch } from '~/lib/http/api-client';
import type { QueuedPhoto } from './photo-queue-store';

const JPEG_TYPE = 'image/jpeg';

/** Photos: the queue uploads them, contract and model screens list and open them. */
export const photosApi = {
  upload: (photo: QueuedPhoto): Promise<Photo> => {
    const form = new FormData();
    form.set('clientId', photo.clientId);
    form.set('kind', photo.kind);
    form.set('ownerId', photo.ownerId);
    form.set('takenAt', photo.takenAt ?? '');
    form.set('file', new Blob([photo.bytes], { type: JPEG_TYPE }), `${photo.clientId}.jpg`);
    return apiFetch('/photos', { method: 'POST', body: form, schema: photoSchema });
  },
  list: (ownerType: PhotoOwnerType, ownerId: string): Promise<PhotoListResponse> =>
    apiFetch(`/photos?${new URLSearchParams({ ownerType, ownerId }).toString()}`, {
      schema: photoListResponseSchema,
    }),
  view: (id: string): Promise<PhotoView> =>
    apiFetch(`/photos/${encodeURIComponent(id)}/view`, { method: 'POST', schema: photoViewSchema }),
  hide: (id: string): Promise<Photo> =>
    apiFetch(`/photos/${encodeURIComponent(id)}/hide`, { method: 'POST', schema: photoSchema }),
};
