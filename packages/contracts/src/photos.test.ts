import { describe, expect, it } from 'vitest';
import {
  missingPhotoKinds,
  PHOTO_KINDS_BY_OWNER,
  photoOwnerTypeOf,
  photoUploadFieldsSchema,
  REQUIRED_PHOTO_KINDS,
} from './photos.js';

describe('photos', () => {
  it('lists the required photos still missing, in checklist order', () => {
    expect(missingPhotoKinds('CONTRACT', ['ODOMETER', 'CONTRACT_PAGE'])).toEqual([
      'IDENTITY_DOCUMENT',
      'VEHICLE_FRONT',
      'VEHICLE_REAR',
      'VEHICLE_LEFT',
      'VEHICLE_RIGHT',
    ]);
  });

  it('asks four sides and the odometer at a return and a swap, nothing for an extension', () => {
    expect(missingPhotoKinds('RETURN', ['VEHICLE_FRONT'])).toEqual([
      'VEHICLE_REAR',
      'VEHICLE_LEFT',
      'VEHICLE_RIGHT',
      'ODOMETER',
    ]);
    expect(REQUIRED_PHOTO_KINDS.EXTENSION).toEqual([]);
    expect(PHOTO_KINDS_BY_OWNER.RETURN).toContain('DAMAGE');
    expect(PHOTO_KINDS_BY_OWNER.SWAP_NEW).not.toContain('DAMAGE');
    expect(PHOTO_KINDS_BY_OWNER.EXTENSION).toEqual(['MESSAGE']);
  });

  it('files a licence under its rider and a model photo under its model', () => {
    expect(photoOwnerTypeOf('DRIVER_LICENSE')).toBe('DRIVER');
    expect(photoOwnerTypeOf('BIKE_MODEL')).toBe('BIKE_MODEL');
    expect(photoOwnerTypeOf('ODOMETER')).toBe('CONTRACT');
  });

  it('takes only the kinds of the occasion a photo is sent for', () => {
    const fields = {
      clientId: '3b241101-e2bb-4255-8caf-4136c566a962',
      ownerId: 'ccontract1',
      takenAt: '',
    };
    const refused = photoUploadFieldsSchema.safeParse({
      ...fields,
      ownerType: 'EXTENSION',
      kind: 'ODOMETER',
    });
    expect(refused.error?.issues[0]?.path).toEqual(['kind']);
    expect(
      photoUploadFieldsSchema.safeParse({ ...fields, ownerType: 'RETURN', kind: 'DAMAGE' }).success,
    ).toBe(true);
  });

  it('reads an empty capture time as unknown', () => {
    const fields = photoUploadFieldsSchema.parse({
      clientId: '3b241101-e2bb-4255-8caf-4136c566a962',
      ownerType: 'CONTRACT',
      kind: 'ODOMETER',
      ownerId: 'ccontract1',
      takenAt: '',
    });
    expect(fields.takenAt).toBeNull();
  });
});
