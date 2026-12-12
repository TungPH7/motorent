import { describe, expect, it } from 'vitest';
import { missingPhotoKinds, photoOwnerTypeOf, photoUploadFieldsSchema } from './photos.js';

describe('photos', () => {
  it('lists the required photos still missing, in checklist order', () => {
    expect(missingPhotoKinds(['ODOMETER', 'CONTRACT_PAGE'])).toEqual([
      'IDENTITY_DOCUMENT',
      'VEHICLE_FRONT',
      'VEHICLE_REAR',
      'VEHICLE_LEFT',
      'VEHICLE_RIGHT',
    ]);
  });

  it('files a licence under its rider and a model photo under its model', () => {
    expect(photoOwnerTypeOf('DRIVER_LICENSE')).toBe('DRIVER');
    expect(photoOwnerTypeOf('BIKE_MODEL')).toBe('BIKE_MODEL');
    expect(photoOwnerTypeOf('ODOMETER')).toBe('CONTRACT');
  });

  it('reads an empty capture time as unknown', () => {
    const fields = photoUploadFieldsSchema.parse({
      clientId: '3b241101-e2bb-4255-8caf-4136c566a962',
      kind: 'ODOMETER',
      ownerId: 'ccontract1',
      takenAt: '',
    });
    expect(fields.takenAt).toBeNull();
  });
});
