import type { Contract } from '@motorent/contracts/contracts';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { Card } from '~/components/ui/card/card';
import styles from './money-card.module.css';
import { useMoneyCard } from './use-money-card';

export interface MoneyCardProps {
  contract: Contract;
  /** Opens the payment dialog (with the rent owing filled in, if any). */
  onRecordPayment: () => void;
}

/**
 * The money of a rental (§6.3.2): listed and paper amounts with extensions added, the rent paid and
 * owing, every payment by kind and method, and the deposit apart from revenue: taken, held,
 * deducted and refunded.
 */
export function MoneyCard({ contract, onRecordPayment }: MoneyCardProps) {
  const t = useTranslations();
  const money = useMoneyCard();
  const amount = (value: number) => t('common.vnd', { amount: value });
  return (
    <Card
      title={t('contracts.page.moneyCard')}
      actions={
        <Button variant="ghost" size="sm" onClick={onRecordPayment}>
          {t('contracts.page.recordPayment')}
        </Button>
      }
    >
      <dl className={styles.money}>
        <div className={styles.line}>
          <dt>{t('contracts.page.listedRent')}</dt>
          <dd>{amount(contract.listedRentVnd)}</dd>
        </div>
        <div className={styles.line}>
          <dt>{t('contracts.page.paperRent')}</dt>
          <dd>{amount(contract.paperRentVnd)}</dd>
        </div>
        {contract.delivery && (
          <>
            <div className={styles.line}>
              <dt>{t('contracts.page.listedDeliveryFee')}</dt>
              <dd>{amount(contract.listedDeliveryFeeVnd)}</dd>
            </div>
            <div className={styles.line}>
              <dt>{t('contracts.page.paperDeliveryFee')}</dt>
              <dd>{amount(contract.paperDeliveryFeeVnd)}</dd>
            </div>
          </>
        )}
        <div className={styles.line}>
          <dt>{t('contracts.page.rentPaid')}</dt>
          <dd>{amount(contract.rentPaidVnd)}</dd>
        </div>
      </dl>
      {contract.rentOwingVnd > 0 && (
        <p className={styles.owing}>
          {t('contracts.page.rentOwing', { amount: contract.rentOwingVnd })}
        </p>
      )}
      {contract.adjustments.length > 0 && (
        <ul className={styles.adjustments}>
          {contract.adjustments.map((adjustment, index) => (
            <li key={`${adjustment.line}-${adjustment.kind}-${index.toString()}`}>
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
      <ul className={styles.rows}>
        {contract.payments.map((payment) => (
          <li key={payment.id} className={styles.row}>
            <span className={styles.rowMain}>
              <span>{money.paymentLabel(payment)}</span>
              <strong>{amount(payment.amountVnd)}</strong>
            </span>
            <span className={styles.meta}>
              {t('contracts.page.paymentMeta', {
                time: money.at(payment.receivedAt),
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
      <h3 className={styles.subtitle}>{t('contracts.page.deposit')}</h3>
      <dl className={styles.money}>
        <div className={styles.line}>
          <dt>{t('contracts.page.deposit')}</dt>
          <dd>{amount(contract.deposit.amountVnd)}</dd>
        </div>
        <div className={styles.line}>
          <dt>{t('contracts.page.depositMethodOf')}</dt>
          <dd>{money.methodLabel(contract.deposit.method)}</dd>
        </div>
      </dl>
      <p className={styles.held}>
        {t('contracts.page.held', { amount: contract.deposit.heldVnd })}
      </p>
      {contract.depositMovements.length > 1 && (
        <ul aria-label={t('contracts.page.depositMovements')} className={styles.rows}>
          {contract.depositMovements.map((movement, index) => (
            <li key={`${movement.kind}-${index.toString()}`} className={styles.row}>
              <span className={styles.rowMain}>
                <span>{money.movementLabel(movement)}</span>
                <strong>{amount(movement.amountVnd)}</strong>
              </span>
              <span className={styles.meta}>
                {t('contracts.page.madeBy', {
                  name: movement.by.displayName,
                  time: money.at(movement.at),
                })}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className={styles.meta}>{t('contracts.guarantee')}</p>
    </Card>
  );
}
