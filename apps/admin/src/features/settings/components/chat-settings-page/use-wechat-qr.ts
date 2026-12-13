import { SHOP_PHOTO_OWNER_ID } from '@motorent/contracts/photos';
import { usePhotos } from '~/lib/photos/photos-query';

/** The shop's WeChat QR: the api keeps one, hiding the older ones when a new one arrives. */
export function useWechatQr() {
  const photos = usePhotos('SHOP', SHOP_PHOTO_OWNER_ID);
  const current = photos.data?.data.filter((photo) => photo.kind === 'WECHAT_QR').at(-1);
  return { current, ownerId: SHOP_PHOTO_OWNER_ID };
}
