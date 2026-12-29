import { BIKE_COLORS } from '@motorent/contracts/bike-colors';
import type { Photo } from '@motorent/contracts/photos';
import { useTranslations } from 'use-intl';
import { SelectField } from '~/components/ui/select-field/select-field';
import { usePhotoColor } from './use-photo-color';

/** Which colour of the bike a model photo shows, so the site can show the right photo. */
export function PhotoColorSelect({ photo }: { photo: Photo }) {
  const t = useTranslations('fleet');
  const { value, choose } = usePhotoColor(photo);
  return (
    <SelectField
      label={t('photos.color')}
      value={value}
      onChange={(event) => choose(event.target.value)}
    >
      <option value="">{t('photos.anyColor')}</option>
      {BIKE_COLORS.map((color) => (
        <option key={color} value={color}>
          {t(`colors.${color}`)}
        </option>
      ))}
    </SelectField>
  );
}
