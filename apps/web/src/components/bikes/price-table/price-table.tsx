import type { PublicBikeModel } from '@motorent/contracts/public-site';
import { useTranslations } from 'next-intl';
import type { Locale } from '~/config/i18n';
import { ROUTES } from '~/config/routes';
import { Link } from '~/i18n/navigation';
import { PLAN_KEYS, planPrice } from '~/lib/bikes/plans';
import { formatVnd } from '~/lib/format/money';
import styles from './price-table.module.css';

/**
 * Every model's price per plan and its deposit, in dong. On a narrow screen the table scrolls
 * sideways in its own frame, which keyboard users can focus and scroll.
 */
export function PriceTable({
  models,
  locale,
}: {
  models: readonly PublicBikeModel[];
  locale: Locale;
}) {
  const t = useTranslations('prices');
  const tBikes = useTranslations('bikes');
  return (
    <div role="region" aria-label={t('tableLabel')} tabIndex={0} className={styles.frame}>
      <table className={styles.table}>
        <caption className={styles.caption}>{t('caption')}</caption>
        <thead>
          <tr>
            <th scope="col">{t('bike')}</th>
            {PLAN_KEYS.map((plan) => (
              <th key={plan} scope="col">
                {tBikes(`plans.${plan}`)}
              </th>
            ))}
            <th scope="col">{tBikes('deposit')}</th>
          </tr>
        </thead>
        <tbody>
          {models.map((model) => (
            <tr key={model.slug}>
              <th scope="row">
                <Link href={ROUTES.bike(model.slug)}>{model.name}</Link>
              </th>
              {PLAN_KEYS.map((plan) => {
                const vnd = planPrice(model, plan);
                return (
                  <td key={plan}>
                    {vnd > 0 ? (
                      formatVnd(vnd, locale)
                    ) : (
                      <>
                        <span aria-hidden="true">—</span>
                        <span className={styles.srOnly}>{t('notOffered')}</span>
                      </>
                    )}
                  </td>
                );
              })}
              <td>
                {model.depositVnd > 0 ? formatVnd(model.depositVnd, locale) : tBikes('depositNone')}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
