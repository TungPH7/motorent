import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { Card } from '~/components/ui/card/card';
import { ListRow } from '~/components/ui/list-row/list-row';
import { PageHeader } from '~/components/ui/page-header/page-header';
import { CreateFeeItemForm, EditFeeItemForm } from './fee-item-forms';
import styles from './fee-items-page.module.css';
import { useFeeItemsPage } from './use-fee-items-page';

/** ADM-SET02: the owner's fee table (owner only). */
export function FeeItemsPage() {
  const t = useTranslations();
  const { items, isLoading, errorText, retry, active, editingId, startEditing, stopEditing } =
    useFeeItemsPage();
  return (
    <section className={styles.page}>
      <PageHeader
        title={t('fees.title')}
        subtitle={t('fees.subtitle')}
        back={{ to: '/settings', label: t('settings.back') }}
      />
      <Card title={t('fees.createCard')}>
        <CreateFeeItemForm />
      </Card>
      {isLoading && <p role="status">{t('common.loading')}</p>}
      {errorText !== null && (
        <div role="alert" className={styles.error}>
          <p>{errorText}</p>
          <Button variant="ghost" size="sm" onClick={retry}>
            {t('common.retry')}
          </Button>
        </div>
      )}
      {items?.length === 0 && <p>{t('fees.empty')}</p>}
      <ul className={styles.list}>
        {items?.map((item) => (
          <li key={item.id} className={styles.item}>
            {editingId === item.id ? (
              <EditFeeItemForm item={item} onDone={stopEditing} />
            ) : (
              <ListRow
                name={item.name}
                isActive={active.isActive(item)}
                isSaving={active.isSaving(item)}
                onToggle={(isActive) => active.toggle(item, isActive)}
                onEdit={() => startEditing(item.id)}
              >
                <span className={styles.name}>{item.name}</span>
                <span className={styles.amount}>{t('common.vnd', { amount: item.amountVnd })}</span>
              </ListRow>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
