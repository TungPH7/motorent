import { useId } from 'react';
import { Link } from 'react-router';
import { useTranslations } from 'use-intl';
import { Badge } from '~/components/ui/badge/badge';
import type { FleetGroup } from '../../model/group-fleet';
import styles from './fleet-page.module.css';

export interface BikeModelCardProps {
  group: FleetGroup;
  isOwner: boolean;
  locationNames: ReadonlyMap<string, string> | null;
}

const PRICE_KEYS = ['dayVnd', 'weekVnd', 'monthVnd', 'hourVnd', 'depositVnd'] as const;

/** One model: what it is, its prices, and its vehicles. The owner opens it to edit. */
export function BikeModelCard({ group, isOwner, locationNames }: BikeModelCardProps) {
  const t = useTranslations();
  const headingId = useId();
  const { model, vehicles } = group;
  return (
    <section
      aria-labelledby={headingId}
      className={[styles.card, model.isActive ? '' : styles.retired].filter(Boolean).join(' ')}
    >
      <header className={styles.cardHeader}>
        <h2 id={headingId} className={styles.cardTitle}>
          {isOwner ? (
            <Link to={`/fleet/models/${model.id}`} className={styles.cardLink}>
              {model.name}
            </Link>
          ) : (
            model.name
          )}
        </h2>
        <span className={styles.badges}>
          <Badge tone="info">{t(`fleet.types.${model.type}`)}</Badge>
          <Badge>{t(`fleet.licenseClasses.${model.licenseClass}`)}</Badge>
          {!model.isActive && <Badge tone="bad">{t('common.inactive')}</Badge>}
        </span>
      </header>
      <dl className={styles.prices}>
        {PRICE_KEYS.map((key) => (
          <div key={key} className={styles.price}>
            <dt>{t(`fleet.${key}`)}</dt>
            <dd>{t('common.vnd', { amount: model[key] })}</dd>
          </div>
        ))}
      </dl>
      {vehicles.length === 0 ? (
        <p className={styles.noVehicles}>{t('fleet.noVehicles')}</p>
      ) : (
        <ul className={styles.vehicles}>
          {vehicles.map((vehicle) => (
            <li key={vehicle.id}>
              <Link
                to={`/fleet/vehicles/${vehicle.id}`}
                className={[styles.vehicle, vehicle.isActive ? '' : styles.retired]
                  .filter(Boolean)
                  .join(' ')}
              >
                <span className={styles.plate}>{vehicle.plate}</span>
                <span className={styles.meta}>
                  {t(`fleet.colors.${vehicle.color}`)} ·{' '}
                  {t('fleet.odometer', { km: vehicle.odometerKm })}
                  {locationNames !== null && ` · ${locationNames.get(vehicle.locationId) ?? ''}`}
                </span>
                <span className={styles.badges}>
                  {vehicle.technicalStatus === 'IN_MAINTENANCE' && (
                    <Badge tone="warn">{t('fleet.statuses.IN_MAINTENANCE')}</Badge>
                  )}
                  {!vehicle.isActive && <Badge tone="bad">{t('common.inactive')}</Badge>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
