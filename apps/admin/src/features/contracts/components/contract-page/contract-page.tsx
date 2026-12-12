import { METERS_PER_KM } from '@motorent/contracts/delivery-fee';
import { Plus } from 'lucide-react';
import { useTranslations } from 'use-intl';
import { Badge } from '~/components/ui/badge/badge';
import { Button } from '~/components/ui/button/button';
import { ButtonLink } from '~/components/ui/button/button-link';
import { Card } from '~/components/ui/card/card';
import { PageHeader } from '~/components/ui/page-header/page-header';
import { ContractCorrectionForm } from '../contract-correction-form/contract-correction-form';
import { PaymentDialog } from '../payment-dialog/payment-dialog';
import { DriverLicencePhotos } from '../photo-checklist/driver-licence-photos';
import { PhotoChecklist } from '../photo-checklist/photo-checklist';
import styles from './contract-page.module.css';
import { useContractPage } from './use-contract-page';

/** ADM-RENT02: a rental under way — its photos, money and handover record. */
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
            <ButtonLink
              variant="ghost"
              to={`/contracts/new?fromContract=${encodeURIComponent(contract.id)}`}
            >
              <Plus aria-hidden="true" className={styles.icon} />
              {t('contracts.page.sameGuest')}
            </ButtonLink>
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
          {(contract.overdue || contract.unlicensedDriver) && (
            <p className={styles.badges}>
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

          <Card
            title={t('contracts.page.moneyCard')}
            actions={
              <Button variant="ghost" size="sm" onClick={page.openPayment}>
                {t('contracts.page.recordPayment')}
              </Button>
            }
          >
            <dl className={styles.money}>
              <div className={styles.line}>
                <dt>{t('contracts.page.listedRent')}</dt>
                <dd>{t('common.vnd', { amount: contract.listedRentVnd })}</dd>
              </div>
              <div className={styles.line}>
                <dt>{t('contracts.page.paperRent')}</dt>
                <dd>{t('common.vnd', { amount: contract.paperRentVnd })}</dd>
              </div>
              {contract.delivery && (
                <>
                  <div className={styles.line}>
                    <dt>{t('contracts.page.listedDeliveryFee')}</dt>
                    <dd>{t('common.vnd', { amount: contract.listedDeliveryFeeVnd })}</dd>
                  </div>
                  <div className={styles.line}>
                    <dt>{t('contracts.page.paperDeliveryFee')}</dt>
                    <dd>{t('common.vnd', { amount: contract.paperDeliveryFeeVnd })}</dd>
                  </div>
                </>
              )}
            </dl>
            {contract.adjustments.length > 0 && (
              <ul className={styles.adjustments}>
                {contract.adjustments.map((adjustment) => (
                  <li key={`${adjustment.line}-${adjustment.kind}`}>
                    {t('contracts.adjustment', {
                      kind: adjustment.kind,
                      amount: adjustment.amountVnd,
                      line: adjustment.line,
                    })}
                    {' — '}
                    <span className={styles.reason}>{adjustment.reason}</span>
                  </li>
                ))}
              </ul>
            )}
            <h3 className={styles.subtitle}>{t('contracts.page.payments')}</h3>
            <ul className={styles.payments}>
              {contract.payments.map((payment) => (
                <li key={payment.id} className={styles.payment}>
                  <span className={styles.paymentMain}>
                    <span>
                      {t('contracts.page.paymentOf', {
                        category: t(`contracts.categories.${payment.category}`),
                        method: t(`contracts.ledgerMethods.${payment.method}`),
                      })}
                    </span>
                    <strong>{t('common.vnd', { amount: payment.amountVnd })}</strong>
                  </span>
                  <span className={styles.meta}>
                    {t('contracts.page.paymentMeta', {
                      time: page.at(payment.receivedAt),
                      name: payment.receivedBy.displayName,
                    })}
                    {payment.foreignCash &&
                      ` · ${t('contracts.page.foreign', {
                        amount: payment.foreignCash.amount,
                        currency: payment.foreignCash.currency,
                      })}`}
                    {payment.note !== '' && ` · ${payment.note}`}
                  </span>
                </li>
              ))}
            </ul>
            <p className={styles.line}>
              <span>{t('contracts.page.deposit')}</span>
              <strong>{t('common.vnd', { amount: contract.deposit.amountVnd })}</strong>
            </p>
            <p className={styles.meta}>{t('contracts.guarantee')}</p>
          </Card>

          <Card
            title={t('contracts.page.handoverCard')}
            actions={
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
                  <dt>{t('contracts.fuel')}</dt>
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
          <PaymentDialog contract={contract} open={page.paying} onClose={page.closePayment} />
        </>
      )}
    </section>
  );
}
