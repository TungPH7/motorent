import { DOCUMENT_TYPES, type CustomerDetail } from '@motorent/contracts/customers';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { SelectField } from '~/components/ui/select-field/select-field';
import { TextField } from '~/components/ui/text-field/text-field';
import styles from './document-fields.module.css';
import { useDocumentFields } from './use-document-fields';

/** A contract needs the guest's document (§6.3.3): taken here when the guest has none yet. */
export function DocumentFields({ customer }: { customer: CustomerDetail }) {
  const t = useTranslations();
  const fields = useDocumentFields(customer);
  return (
    <form className={styles.form} onSubmit={fields.onSubmit} noValidate>
      <p role="alert" className={styles.needed}>
        {t('contracts.documentNeeded')}
      </p>
      <div className={styles.fields}>
        <SelectField
          label={t('customers.documentType')}
          value={fields.documentType}
          error={fields.errors.documentType}
          onChange={(event) =>
            fields.setDocumentType(DOCUMENT_TYPES.find((type) => type === event.target.value) ?? '')
          }
        >
          <option value="">{t('customers.noDocument')}</option>
          {DOCUMENT_TYPES.map((type) => (
            <option key={type} value={type}>
              {t(`customers.documentTypes.${type}`)}
            </option>
          ))}
        </SelectField>
        <TextField
          label={t('customers.documentNumber')}
          autoComplete="off"
          value={fields.documentNumber}
          error={fields.errors.documentNumber}
          onChange={(event) => fields.setDocumentNumber(event.target.value)}
        />
      </div>
      <div className={styles.actions}>
        <Button variant="ghost" type="submit" loading={fields.isSaving}>
          {t('contracts.saveDocument')}
        </Button>
      </div>
    </form>
  );
}
