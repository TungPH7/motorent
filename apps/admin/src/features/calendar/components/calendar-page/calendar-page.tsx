import { Camera, ChevronLeft, ChevronRight, Clock, Plus } from 'lucide-react';
import { Link } from 'react-router';
import { useTranslations } from 'use-intl';
import { Badge } from '~/components/ui/badge/badge';
import { Button } from '~/components/ui/button/button';
import { ButtonLink } from '~/components/ui/button/button-link';
import { PageHeader } from '~/components/ui/page-header/page-header';
import styles from './calendar-page.module.css';
import { useCalendarPage } from './use-calendar-page';

/** ADM-CAL01: a week of each bike, its holds as bars; an empty spot holds the bike that day. */
export function CalendarPage() {
  const t = useTranslations();
  const page = useCalendarPage();
  return (
    <section className={styles.page}>
      <PageHeader
        title={t('calendar.title')}
        subtitle={t('calendar.subtitle')}
        actions={
          <ButtonLink variant="accent" to="/holds/new">
            <Plus aria-hidden="true" className={styles.icon} />
            {t('holds.create')}
          </ButtonLink>
        }
      />
      <div className={styles.toolbar}>
        <p className={styles.range}>{page.rangeLabel}</p>
        <div className={styles.nav}>
          <Button
            variant="ghost"
            size="sm"
            aria-label={t('calendar.previousWeek')}
            onClick={page.previousWeek}
          >
            <ChevronLeft aria-hidden="true" className={styles.icon} />
          </Button>
          <Button variant="ghost" size="sm" onClick={page.goToday}>
            {t('calendar.today')}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            aria-label={t('calendar.nextWeek')}
            onClick={page.nextWeek}
          >
            <ChevronRight aria-hidden="true" className={styles.icon} />
          </Button>
        </div>
      </div>
      {page.isLoading && <p role="status">{t('common.loading')}</p>}
      {page.errorText !== null && (
        <div role="alert" className={styles.error}>
          <p>{page.errorText}</p>
          <Button variant="ghost" size="sm" onClick={page.retry}>
            {t('common.retry')}
          </Button>
        </div>
      )}
      {page.vehicles?.length === 0 && (
        <div className={styles.empty}>
          <p>{t('calendar.noVehicles')}</p>
          <ButtonLink variant="ghost" to="/fleet">
            {t('calendar.addVehicle')}
          </ButtonLink>
        </div>
      )}
      {page.vehicles !== undefined && page.vehicles.length > 0 && (
        <div className={styles.board}>
          <ol className={styles.days} aria-label={t('calendar.days')}>
            {page.days.map((day) => {
              const heading = page.dayHeading(day);
              return (
                <li
                  key={day.date}
                  className={styles.day}
                  aria-current={day.isToday ? 'date' : undefined}
                >
                  <span className={styles.weekday}>{heading.weekday}</span>
                  <span className={styles.date}>{heading.date}</span>
                </li>
              );
            })}
          </ol>
          {page.vehicles.map((vehicle) => (
            <div
              key={vehicle.id}
              role="group"
              aria-labelledby={page.laneId(vehicle)}
              className={styles.vehicle}
            >
              <p id={page.laneId(vehicle)} className={styles.vehicleName}>
                <span>
                  {vehicle.plate} · {vehicle.bikeModelName}
                </span>
                {vehicle.technicalStatus === 'IN_MAINTENANCE' && (
                  <Badge tone="warn">{t('holds.inMaintenance')}</Badge>
                )}
              </p>
              <div className={styles.lane}>
                <div className={styles.spots}>
                  {page.days.map((day) => (
                    <Link
                      key={day.date}
                      to={page.newHoldHref(vehicle, day)}
                      className={styles.spot}
                      data-today={day.isToday || undefined}
                      aria-label={page.spotLabel(day)}
                    />
                  ))}
                </div>
                <div className={styles.bars}>
                  {page.barsOf(vehicle.id).map((bar) => (
                    <Link
                      key={bar.entryId}
                      to={`/${bar.kind === 'HOLD' ? 'holds' : 'contracts'}/${bar.linkId}`}
                      className={styles.bar}
                      data-kind={bar.kind}
                      data-status={bar.returned ? 'RETURNED' : undefined}
                      data-tone={bar.overdue ? 'warn' : 'neutral'}
                      data-starts-before={bar.startsBefore || undefined}
                      data-ends-after={bar.endsAfter || undefined}
                      aria-label={page.barLabel(bar)}
                      style={{
                        gridRow: bar.row + 1,
                        marginInlineStart: `${bar.startPercent}%`,
                        width: `${bar.endPercent - bar.startPercent}%`,
                      }}
                    >
                      {bar.overdue && (
                        <>
                          <Clock aria-hidden="true" className={styles.barIcon} />
                          <span className="visually-hidden">{page.overdueText(bar)}</span>
                        </>
                      )}
                      {bar.missingPhotos && (
                        <>
                          <Camera aria-hidden="true" className={styles.barIcon} />
                          <span className="visually-hidden">{t('calendar.missingPhotos')}</span>
                        </>
                      )}
                      <span className={styles.barText}>{bar.customerName}</span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
