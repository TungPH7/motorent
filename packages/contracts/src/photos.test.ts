import { describe, expect, it } from 'vitest';
import {
  missingPhotoKinds,
  PHOTO_KINDS_BY_OWNER,
  photoColorRequestSchema,
  photoUploadFieldsSchema,
  REQUIRED_PHOTO_KINDS,
  SINGLE_PHOTO_KINDS,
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

  const uploadOf = (ownerType: string, kind: string) =>
    photoUploadFieldsSchema.safeParse({
      clientId: '3b241101-e2bb-4255-8caf-4136c566a962',
      ownerId: 'cowner1',
      takenAt: '',
      ownerType,
      kind,
    });

  it('accepts HOME_HERO_WIDE and HOME_HERO_TALL for SHOP and BIKE_ISLAND for BIKE_MODEL', () => {
    expect(uploadOf('SHOP', 'HOME_HERO_WIDE').success).toBe(true);
    expect(uploadOf('SHOP', 'HOME_HERO_TALL').success).toBe(true);
    expect(uploadOf('BIKE_MODEL', 'BIKE_ISLAND').success).toBe(true);
  });

  it('refuses BIKE_ISLAND for SHOP', () => {
    const refused = uploadOf('SHOP', 'BIKE_ISLAND');
    expect(refused.error?.issues).toMatchObject([
      { path: ['kind'], params: { key: 'photoKindNotAllowed' } },
    ]);
  });

  it('SINGLE_PHOTO_KINDS lists WECHAT_QR, HOME_HERO_WIDE, HOME_HERO_TALL, BIKE_ISLAND', () => {
    expect(SINGLE_PHOTO_KINDS).toEqual([
      'WECHAT_QR',
      'HOME_HERO_WIDE',
      'HOME_HERO_TALL',
      'BIKE_ISLAND',
    ]);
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

  it('takes a known colour for a photo, or null for every colour, and nothing else', () => {
    expect(photoColorRequestSchema.parse({ color: 'RED' })).toEqual({ color: 'RED' });
    expect(photoColorRequestSchema.parse({ color: null })).toEqual({ color: null });
    for (const body of [{}, { color: '' }, { color: 'PURPLE' }, { color: 'RED', hidden: true }]) {
      expect(photoColorRequestSchema.safeParse(body).success).toBe(false);
    }
  });
});
