import { useTranslations } from 'use-intl';
import { PageHeader } from '~/components/ui/page-header/page-header';
import { BikeModelIsland } from '../bike-model-island/bike-model-island';
import { BikeModelPhotos } from '../bike-model-photos/bike-model-photos';
import { BikeModelForm } from './bike-model-form';
import styles from './bike-model-form-page.module.css';
import { useBikeModelFormPage } from './use-bike-model-form-page';

/** ADM-FLEET02: add or edit a bike model (owner only). */
export function BikeModelFormPage() {
  const t = useTranslations('fleet');
  const tc = useTranslations('common');
  const { mode, model, isLoading } = useBikeModelFormPage();
  return (
    <section className={styles.page}>
      <PageHeader
        title={mode === 'create' ? t('createModelTitle') : t('editModelTitle')}
        back={{ to: '/fleet', label: t('back') }}
      />
      {isLoading && <p role="status">{tc('loading')}</p>}
      {mode === 'edit' && !isLoading && !model && <p role="alert">{t('modelNotFound')}</p>}
      {(mode === 'create' || model) && <BikeModelForm key={model?.id ?? 'new'} model={model} />}
      {model && <BikeModelPhotos modelId={model.id} modelName={model.name} />}
      {model && <BikeModelIsland modelId={model.id} modelName={model.name} />}
    </section>
  );
}
