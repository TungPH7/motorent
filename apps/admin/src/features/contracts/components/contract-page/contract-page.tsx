import { METERS_PER_KM } from '@motorent/contracts/delivery-fee';
import { ArrowLeftRight, CalendarPlus, Plus, Undo2, History } from 'lucide-react';
import { useTranslations } from 'use-intl';
import { energyLabelKey } from '~/lib/rental/energy-label';
import { Badge } from '~/components/ui/badge/badge';
import { Button } from '~/components/ui/button/button';
import { ButtonLink } from '~/components/ui/button/button-link';
import { Card } from '~/components/ui/card/card';
import { PageHeader } from '~/components/ui/page-header/page-header';
import { AddendaCard } from '../addenda-card/addenda-card';
import { ContractCorrectionForm } from '../contract-correction-form/contract-correction-form';
import { MoneyCard } from '../money-card/money-card';
import { PaymentDialog } from '../payment-dialog/payment-dialog';
import { DriverLicencePhotos } from '../photo-checklist/driver-licence-photos';
import { PhotoChecklist } from '../photo-checklist/photo-checklist';
import { ReturnCard } from '../return-card/return-card';
import styles from './contract-page.module.css';
import { useContractPage } from './use-contract-page';

/**
 * ADM-RENT02: a rental — its photos, money, handover record, addenda and return. A rental under
 * way can be extended, swapped to another bike or taken back; a returned one is read only.
 */
export function ContractPage() {
  const t = useTranslations();
  const page = useContractPage();
  const { contract } = page;
  return (
    <section className={styles.page}>
      <PageHeader
        title={contract?.customer.fullName ?? t('contracts.title')}
        subtitle={
          contract ? `${contract.vehicle.plate} · ${contract.vehicle.bikeModelName}` : undefined
        }
        back={{ to: '/contracts', label: t('contracts.back') }}
        actions={
          contract && (
            <>
              {page.active && (
                <>
                  <ButtonLink variant="ghost" to={`/contracts/${contract.id}/extend`}>
                    <CalendarPlus aria-hidden="true" className={styles.icon} />
                    {t('contracts.page.extend')}
                  </ButtonLink>
                  <ButtonLink variant="ghost" to={`/contracts/${contract.id}/swap`}>
                    <ArrowLeftRight aria-hidden="true" className={styles.icon} />
                    {t('contracts.page.swap')}
                  </ButtonLink>
                  <ButtonLink variant="accent" to={`/contracts/${contract.id}/return`}>
                    <Undo2 aria-hidden="true" className={styles.icon} />
                    {t('contracts.page.takeBack')}
                  </ButtonLink>
                </>
              )}
              {page.isOwner && (
                <ButtonLink
                  variant="ghost"
                  to={`/audit?entityType=Contract&entityId=${encodeURIComponent(contract.id)}`}
                >
                  <History aria-hidden="true" className={styles.icon} />
                  {t('contracts.page.history')}
                </ButtonLink>
              )}
              <ButtonLink
                variant="ghost"
                to={`/contracts/new?fromContract=${encodeURIComponent(contract.id)}`}
              >
                <Plus aria-hidden="true" className={styles.icon} />
                {t('contracts.page.sameGuest')}
              </ButtonLink>
            </>
          )
        }
      />
      {page.isLoading && <p role="status">{t('common.loading')}</p>}
      {page.notFound && <p role="alert">{t('contracts.notFound')}</p>}
      {page.errorText !== null && (
        <div role="alert" className={styles.error}>
          <p>{page.errorText}</p>
          <Button variant="ghost" size="sm" onClick={page.retry}>
            {t('common.retry')}
          </Button>
        </div>
      )}
      {contract && (
        <>
          {(contract.overdue || contract.unlicensedDriver || !page.active) && (
            <p className={styles.badges}>
              {!page.active && <Badge tone="neutral">{t('contracts.page.returned')}</Badge>}
              {contract.overdue && <Badge tone="warn">{t('contracts.overdue')}</Badge>}
              {contract.unlicensedDriver && <Badge tone="info">{t('contracts.unlicensed')}</Badge>}
            </p>
          )}
          <Card title={t('contracts.page.info')}>
            <dl className={styles.facts}>
              <div className={styles.fact}>
                <dt>{t('contracts.paperNumber')}</dt>
                <dd>{contract.paperNumber}</dd>
              </div>
              <div className={styles.fact}>
                <dt>{t('contracts.page.period')}</dt>
                <dd>{page.period(contract)}</dd>
              </div>
              <div className={styles.fact}>
                <dt>{t('contracts.page.riders')}</dt>
                <dd>{contract.drivers.map((driver) => driver.fullName).join(', ')}</dd>
              </div>
              <div className={styles.fact}>
                <dt>{t('contracts.deliveryCard')}</dt>
                <dd>
                  {contract.delivery
                    ? t('contracts.page.deliveryTo', {
                        address: contract.delivery.address,
                        km: contract.delivery.distanceMeters / METERS_PER_KM,
                      })
                    : t('contracts.page.noDelivery')}
                </dd>
              </div>
              <div className={styles.fact}>
                <dt>{t('contracts.page.location')}</dt>
                <dd>
                  {contract.location.name} ·{' '}
                  {t('contracts.page.createdBy', { name: contract.createdBy.displayName })}
                </dd>
              </div>
            </dl>
          </Card>

          <Card title={t('contracts.page.photosCard')}>
            <PhotoChecklist
              ownerType="CONTRACT"
              ownerId={contract.id}
              missingKinds={contract.missingPhotoKinds}
              title={t('contracts.page.photosCard')}
            />
            <DriverLicencePhotos riders={contract.drivers} />
          </Card>

          <MoneyCard contract={contract} onRecordPayment={page.openPayment} />

          <Card
            title={t('contracts.page.handoverCard')}
            actions={
              page.active &&
              !page.correcting && (
                <Button variant="ghost" size="sm" onClick={page.startCorrection}>
                  {t('contracts.page.correct')}
                </Button>
              )
            }
          >
            {page.correcting ? (
              <ContractCorrectionForm contract={contract} onDone={page.stopCorrection} />
            ) : (
              <dl className={styles.facts}>
                <div className={styles.fact}>
                  <dt>{t('contracts.odometer')}</dt>
                  <dd>{t('contracts.page.km', { km: contract.pickupOdometerKm })}</dd>
                </div>
                <div className={styles.fact}>
                  <dt>{t(energyLabelKey(contract.vehicle.type))}</dt>
                  <dd>{page.fuelText(contract)}</dd>
                </div>
                <div className={styles.fact}>
                  <dt>{t('contracts.page.itemsGiven')}</dt>
                  <dd>
                    {t('contracts.page.items', {
                      helmets: contract.itemsGiven.helmets,
                      raincoats: contract.itemsGiven.raincoats,
                      copy: contract.itemsGiven.registrationCopy ? 'yes' : 'no',
                    })}
                  </dd>
                </div>
                {contract.note !== '' && (
                  <div className={styles.fact}>
                    <dt>{t('contracts.note')}</dt>
                    <dd>{contract.note}</dd>
                  </div>
                )}
              </dl>
            )}
          </Card>
          <AddendaCard contract={contract} />
          <ReturnCard contract={contract} />
          <PaymentDialog contract={contract} open={page.paying} onClose={page.closePayment} />
        </>
      )}
    </section>
  );
}
