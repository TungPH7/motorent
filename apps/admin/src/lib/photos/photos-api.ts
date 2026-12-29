import {
  photoListResponseSchema,
  photoSchema,
  photoViewSchema,
  type Photo,
  type PhotoColorRequest,
  type PhotoFilePart,
  type PhotoListResponse,
  type PhotoOwnerType,
  type PhotoView,
} from '@motorent/contracts/photos';
import { PHOTO_UPLOAD_TIMEOUT_MS } from '~/config/app-config';
import { apiFetch, apiFetchBlob } from '~/lib/http/api-client';
import type { QueuedPhoto } from './photo-queue-store';

const JPEG_TYPE = 'image/jpeg';
/** The multipart field both uploads use (the api's PhotoFileInterceptor and DepthFileInterceptor). */
const FILE_FIELD = 'file';

/** Photos: the queue uploads them, contract and model screens list and open them. */
export const photosApi = {
  /** Gives up after `timeoutMs` with no answer, as on a dropped network: the queue tries again. */
  upload: (photo: QueuedPhoto, timeoutMs = PHOTO_UPLOAD_TIMEOUT_MS): Promise<Photo> => {
    const form = new FormData();
    form.set('clientId', photo.clientId);
    form.set('ownerType', photo.ownerType);
    form.set('kind', photo.kind);
    form.set('ownerId', photo.ownerId);
    form.set('takenAt', photo.takenAt ?? '');
    form.set(FILE_FIELD, new Blob([photo.bytes], { type: JPEG_TYPE }), `${photo.clientId}.jpg`);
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
  /** Says which colour a model photo shows; null: it serves every colour. */
  setColor: (id: string, body: PhotoColorRequest): Promise<Photo> =>
    apiFetch(`/photos/${encodeURIComponent(id)}/color`, {
      method: 'PUT',
      body,
      schema: photoSchema,
    }),
  /** Gives a model photo its depth map (a PNG), replacing the last; the photo comes back with it. */
  uploadDepth: (id: string, png: Blob): Promise<Photo> => {
    const form = new FormData();
    form.set(FILE_FIELD, png, `${id}.depth.png`);
    return apiFetch(`/photos/${encodeURIComponent(id)}/depth`, {
      method: 'PUT',
      body: form,
      schema: photoSchema,
    });
  },
  /** The bytes of a model photo or of its depth map, read through the api (same origin, no CORS). */
  readFile: (id: string, part: PhotoFilePart): Promise<Blob> =>
    apiFetchBlob(
      `/photos/${encodeURIComponent(id)}/file?${new URLSearchParams({ part }).toString()}`,
    ),
};
