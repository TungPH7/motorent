import type { PublicBikeModel, Rates } from '@motorent/contracts/public-site';
import type { Locale } from '~/config/i18n';
import { ModelCard } from '../model-card/model-card';
import styles from './model-grid.module.css';

export interface ModelGridProps {
  models: readonly PublicBikeModel[];
  locale: Locale;
  rates: Rates | null;
  now: Date;
  headingLevel: 2 | 3;
}

/** The models as cards, as many per row as fit. */
export function ModelGrid({ models, locale, rates, now, headingLevel }: ModelGridProps) {
  return (
    <ul role="list" className={styles.grid}>
      {models.map((model) => (
        <li key={model.slug}>
          <ModelCard
            model={model}
            locale={locale}
            rates={rates}
            now={now}
            headingLevel={headingLevel}
          />
        </li>
      ))}
    </ul>
  );
}
