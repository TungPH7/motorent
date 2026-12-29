import {
  depthMapFits,
  depthStorageKeyFor,
  isHideablePhoto,
  isJpeg,
  isSinglePhotoKind,
  photoFormatOf,
  storageKeyFor,
  toPhoto,
  type PhotoWithUploader,
} from './photos.rules';
import { jpegBytes } from '../../../test/support/jpeg';
import { pngBytes } from '../../../test/support/png';
import { webpBytes } from '../../../test/support/webp';

describe('photo rules', () => {
  it('knows a JPEG by its first three bytes, whatever its name says', () => {
    expect(isJpeg(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toBe(true);
    expect(isJpeg(Buffer.from([0x89, 0x50, 0x4e, 0x47]))).toBe(false);
    expect(isJpeg(Buffer.from([0xff, 0xd8]))).toBe(false);
  });

  it.each([
    ['jpg', 'image/jpeg', jpegBytes()],
    ['png', 'image/png', pngBytes(1, 1)],
    ['webp', 'image/webp', webpBytes('VP8X', 1, 1)],
  ])('takes a %s island picture, stored as %s', (extension, contentType, bytes) => {
    const format = photoFormatOf('BIKE_ISLAND', bytes);
    expect(format).toMatchObject({ extension, contentType });
    expect(format?.size(bytes)).toEqual({ width: 1, height: 1 });
    expect(storageKeyFor('BIKE_MODEL', 'm1', 'u1', format?.extension)).toBe(
      `bike-models/m1/u1.${extension}`,
    );
  });

  it.each(['BIKE_MODEL', 'HOME_HERO_WIDE', 'HOME_HERO_TALL', 'WECHAT_QR', 'ODOMETER'] as const)(
    'takes only a JPEG for %s',
    (kind) => {
      expect(photoFormatOf(kind, jpegBytes())?.extension).toBe('jpg');
      expect(photoFormatOf(kind, pngBytes(1, 1))).toBeNull();
      expect(photoFormatOf(kind, webpBytes('VP8X', 1, 1))).toBeNull();
    },
  );

  it('refuses an island that is none of the three, whatever it starts like', () => {
    expect(photoFormatOf('BIKE_ISLAND', Buffer.from('GIF89a'))).toBeNull();
    expect(photoFormatOf('BIKE_ISLAND', Buffer.from('RIFF....WAVE'))).toBeNull();
    expect(photoFormatOf('BIKE_ISLAND', pngBytes(1, 1).subarray(0, 4))).toBeNull();
  });

  it('files photos by owner, named by the id the phone made', () => {
    expect(storageKeyFor('CONTRACT', 'c1', 'u1')).toBe('contracts/c1/u1.jpg');
    expect(storageKeyFor('DRIVER', 'd1', 'u1')).toBe('drivers/d1/u1.jpg');
    expect(storageKeyFor('BIKE_MODEL', 'm1', 'u1')).toBe('bike-models/m1/u1.jpg');
  });

  it('names a depth map after its photo, with a nonce so a new one has a new address', () => {
    expect(depthStorageKeyFor({ storageKey: 'bike-models/m1/c1.jpg' }, 'n1')).toBe(
      'bike-models/m1/c1.depth-n1.png',
    );
  });

  it('fits a depth map of the same shape, no larger than the limit', () => {
    const photo = { width: 1600, height: 1200 };
    expect(depthMapFits(photo, { width: 1024, height: 768 })).toBe(true);
    expect(depthMapFits(photo, { width: 1024, height: 700 })).toBe(false);
    expect(depthMapFits(photo, { width: 1025, height: 769 })).toBe(false);
  });

  it('judges a photo of unknown size on the edge alone', () => {
    const unknown = { width: null, height: null };
    expect(depthMapFits(unknown, { width: 1024, height: 10 })).toBe(true);
    expect(depthMapFits(unknown, { width: 10, height: 1025 })).toBe(false);
  });

  it('lets hero and island photos be hidden, but not the WeChat QR', () => {
    expect(isHideablePhoto({ ownerType: 'SHOP', kind: 'HOME_HERO_WIDE' })).toBe(true);
    expect(isHideablePhoto({ ownerType: 'SHOP', kind: 'HOME_HERO_TALL' })).toBe(true);
    expect(isHideablePhoto({ ownerType: 'SHOP', kind: 'WECHAT_QR' })).toBe(false);
    expect(isHideablePhoto({ ownerType: 'BIKE_MODEL', kind: 'BIKE_ISLAND' })).toBe(true);
    expect(isHideablePhoto({ ownerType: 'ARTICLE', kind: 'ARTICLE_IMAGE' })).toBe(true);
    expect(isHideablePhoto({ ownerType: 'CONTRACT', kind: 'ODOMETER' })).toBe(false);
  });

  it('knows the kinds that keep one live photo', () => {
    expect(isSinglePhotoKind('BIKE_ISLAND')).toBe(true);
    expect(isSinglePhotoKind('BIKE_MODEL')).toBe(false);
  });

  it('gives a depth map address for model photos only', () => {
    const row: PhotoWithUploader = {
      id: 'p1',
      clientId: 'c1',
      kind: 'BIKE_MODEL',
      ownerType: 'BIKE_MODEL',
      ownerId: 'm1',
      storageKey: 'bike-models/m1/c1.jpg',
      depthStorageKey: 'bike-models/m1/c1.depth-n1.png',
      takenAt: null,
      receivedAt: new Date('2026-12-26T00:00:00.000Z'),
      uploadedById: 'u1',
      uploadedBy: { id: 'u1', displayName: 'Lan' },
      hidden: false,
      width: 1600,
      height: 1200,
      color: null,
    };
    const url = (key: string) => `http://s3.test/${key}`;
    expect(toPhoto(row, url).depthUrl).toBe('http://s3.test/bike-models/m1/c1.depth-n1.png');
    expect(toPhoto({ ...row, depthStorageKey: null }, url).depthUrl).toBeNull();
    expect(toPhoto({ ...row, ownerType: 'ARTICLE' }, url).depthUrl).toBeNull();
    expect(toPhoto(row, url).color).toBeNull();
    expect(toPhoto({ ...row, color: 'RED' }, url).color).toBe('RED');
  });
});
