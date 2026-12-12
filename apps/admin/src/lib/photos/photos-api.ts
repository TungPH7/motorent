import {
  photoListResponseSchema,
  photoOwnerTypeOf,
  photoSchema,
  photoViewSchema,
  type Photo,
  type PhotoListResponse,
  type PhotoOwnerType,
  type PhotoView,
} from '@motorent/contracts/photos';
import { PHOTO_UPLOAD_TIMEOUT_MS } from '~/config/app-config';
import { apiFetch } from '~/lib/http/api-client';
import type { QueuedPhoto } from './photo-queue-store';

const JPEG_TYPE = 'image/jpeg';

/** Photos: the queue uploads them, contract and model screens list and open them. */
export const photosApi = {
  /** Gives up after `timeoutMs` with no answer, as on a dropped network: the queue tries again. */
  upload: (photo: QueuedPhoto, timeoutMs = PHOTO_UPLOAD_TIMEOUT_MS): Promise<Photo> => {
    const form = new FormData();
    form.set('clientId', photo.clientId);
    form.set('ownerType', photoOwnerTypeOf(photo.kind));
    form.set('kind', photo.kind);
    form.set('ownerId', photo.ownerId);
    form.set('takenAt', photo.takenAt ?? '');
    form.set('file', new Blob([photo.bytes], { type: JPEG_TYPE }), `${photo.clientId}.jpg`);
    return apiFetch('/photos', {
      method: 'POST',
      body: form,
      schema: photoSchema,
      signal: AbortSignal.timeout(timeoutMs),
    });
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
