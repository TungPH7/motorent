import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { Card } from '~/components/ui/card/card';
import { PageHeader } from '~/components/ui/page-header/page-header';
import { PhotoButton } from '~/components/ui/photo-button/photo-button';
import { PublicPhoto } from '~/components/ui/public-photo/public-photo';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { errorMessage } from '~/lib/http/error-message';
import { useHomeHero } from '../../model/use-home-hero';
import styles from './home-settings-page.module.css';

/** The two hero images of the site's home page (owner only). */
export function HomeSettingsPage() {
  const t = useTranslations();
  const td = useDynamicTranslations();
  const hero = useHomeHero();
  return (
    <section className={styles.page}>
      <PageHeader
        title={t('homeSettings.title')}
        subtitle={t('homeSettings.subtitle')}
        back={{ to: '/settings', label: t('settings.back') }}
      />
      {hero.isLoading && <p role="status">{t('common.loading')}</p>}
      {hero.error !== null && (
        <div role="alert" className={styles.error}>
          <p>{errorMessage(td, hero.error)}</p>
          <Button variant="ghost" size="sm" onClick={hero.retry}>
            {t('common.retry')}
          </Button>
        </div>
      )}
      {hero.hasNone && <p className={styles.hint}>{t('homeSettings.noHero')}</p>}
      {hero.blocks.map(({ key, kind, photo }) => (
        <section key={key} aria-label={t(`photos.kinds.${kind}`)}>
          <Card title={t(`photos.kinds.${kind}`)}>
            <div className={styles.block}>
              <p className={styles.hint}>{t(`homeSettings.${key}.hint`)}</p>
              {photo && (
                <PublicPhoto
                  photo={photo}
                  alt={t(`homeSettings.${key}.alt`)}
                  className={styles[key]}
                />
              )}
              <div className={styles.actions}>
                <PhotoButton
                  kind={kind}
                  ownerType="SHOP"
                  ownerId={hero.ownerId}
                  label={t('homeSettings.upload')}
                  source="file"
                />
                {photo && (
                  <Button
                    variant="ghost"
                    size="sm"
                    loading={hero.hiding === photo.id}
                    onClick={() => hero.hide(photo.id)}
                  >
                    {t('homeSettings.remove')}
                  </Button>
                )}
              </div>
            </div>
          </Card>
        </section>
      ))}
    </section>
  );
}
