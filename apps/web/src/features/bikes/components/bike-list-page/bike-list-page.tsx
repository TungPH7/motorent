import type { PublicBikeModel, Rates } from '@motorent/contracts/public-site';
import { useTranslations } from 'next-intl';
import { ModelGrid } from '~/components/bikes/model-grid/model-grid';
import type { Locale } from '~/config/i18n';
import page from '~/styles/page.module.css';

export interface BikeListPageProps {
  models: readonly PublicBikeModel[];
  locale: Locale;
  rates: Rates | null;
  now: Date;
}

/** Every model with today's status and its day price; a friendly line when there are none. */
export function BikeListPage({ models, locale, rates, now }: BikeListPageProps) {
  const t = useTranslations('bikes');
  return (
    <main id="main" className={`${page.container} ${page.main} ${page.stack}`}>
      <div>
        <h1 className={page.title}>{t('title')}</h1>
        <p className={page.lead}>{t('lead')}</p>
      </div>
      {models.length > 0 ? (
        <ModelGrid models={models} locale={locale} rates={rates} now={now} headingLevel={2} />
      ) : (
        <p>{t('empty')}</p>
      )}
    </main>
  );
}
