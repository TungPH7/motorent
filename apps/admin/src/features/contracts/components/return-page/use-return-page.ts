import { missingPhotoKinds } from '@motorent/contracts/photos';
import { useParams } from 'react-router';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { errorMessage } from '~/lib/http/error-message';
import { usePhotos } from '~/lib/photos/photos-query';
import { useFeeItems, useShopSettings } from '~/lib/settings/settings-query';
import { useContractWithFleet } from '../../model/use-contract-with-fleet';

/**
 * /contracts/:id/return: the contract, the fleet's prices, the delivery rule and the fee table, once
 * all are in; and the return photos the api still misses.
 */
export function useReturnPage() {
  const t = useDynamicTranslations();
  const { id } = useParams();
  const base = useContractWithFleet(id);
  const settings = useShopSettings();
  const feeItems = useFeeItems();
  const photos = usePhotos('RETURN', id ?? '');
  const failed = [settings, feeItems].find((query) => query.isError);
  const ready =
    base.ready && settings.data && feeItems.data
      ? { ...base.ready, settings: settings.data, feeTable: feeItems.data.data }
      : null;
  return {
    id: id ?? '',
    ready,
    closed: base.closed,
    errorText: base.errorText ?? (failed ? errorMessage(t, failed.error) : null),
    isLoading: ready === null && base.errorText === null && !failed,
    retry: () => {
      base.retry();
      void settings.refetch();
      void feeItems.refetch();
    },
    missingPhotoKinds: missingPhotoKinds(
      'RETURN',
      (photos.data?.data ?? []).map((photo) => photo.kind),
    ),
  };
}
