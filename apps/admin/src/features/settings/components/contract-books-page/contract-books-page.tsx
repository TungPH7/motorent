import type { ContractBook } from '@motorent/contracts/alerts';
import { Controller } from 'react-hook-form';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { NumberField } from '~/components/ui/number-field/number-field';
import { PageHeader } from '~/components/ui/page-header/page-header';
import { TextField } from '~/components/ui/text-field/text-field';
import styles from './contract-books-page.module.css';
import { useContractBooksPage, useCreateBookForm, useVoidForm } from './use-contract-books-page';

function VoidForm({ book }: { book: ContractBook }) {
  const t = useTranslations('books');
  const { form, onSubmit, isSubmitting } = useVoidForm(book);
  return (
    <form className={styles.inline} onSubmit={(event) => void onSubmit(event)} noValidate>
      <Controller
        control={form.control}
        name="number"
        render={({ field, fieldState }) => (
          <NumberField
            label={t('voidNumber')}
            name={field.name}
            ref={field.ref}
            onBlur={field.onBlur}
            value={field.value}
            onChange={field.onChange}
            error={fieldState.error?.message}
          />
        )}
      />
      <TextField
        label={t('voidReason')}
        autoComplete="off"
        error={form.formState.errors.reason?.message}
        {...form.register('reason')}
      />
      <Button variant="ghost" type="submit" loading={isSubmitting}>
        {t('void')}
      </Button>
    </form>
  );
}

/** ADM-SET04: the printed books of paper contracts; a skipped number is reported (§6.3.4). */
export function ContractBooksPage() {
  const t = useTranslations('books');
  const tc = useTranslations('common');
  const page = useContractBooksPage();
  const create = useCreateBookForm();
  return (
    <section className={styles.page}>
      <PageHeader title={t('title')} subtitle={t('subtitle')} />
      {page.isLoading && <p role="status">{tc('loading')}</p>}
      {page.errorText !== null && (
        <div role="alert">
          <p>{page.errorText}</p>
          <Button variant="ghost" size="sm" onClick={page.retry}>
            {tc('retry')}
          </Button>
        </div>
      )}
      {page.isEmpty && <p className={styles.muted}>{t('empty')}</p>}
      <ul className={styles.list}>
        {page.books.map((book) => (
          <li key={book.id} className={styles.card}>
            <h2 className={styles.heading}>
              {t('range', {
                prefix: book.prefix === '' ? '' : `${book.prefix} `,
                first: book.firstNumber,
                last: book.lastNumber,
              })}
            </h2>
            <p>{t('used', { count: book.usedCount })}</p>
            <p className={book.missing.length > 0 ? styles.bad : styles.muted}>
              {book.missing.length > 0 ? page.missingText(book) : t('noneMissing')}
            </p>
            {book.voided.length > 0 && (
              <ul className={styles.voided}>
                {book.voided.map((sheet) => (
                  <li key={sheet.number}>
                    {t('voidedLine', { number: sheet.number, reason: sheet.reason })}
                  </li>
                ))}
              </ul>
            )}
            <VoidForm book={book} />
          </li>
        ))}
      </ul>
      <form
        className={styles.card}
        onSubmit={(event) => void create.onSubmit(event)}
        noValidate
        aria-label={t('addTitle')}
      >
        <h2 className={styles.heading}>{t('addTitle')}</h2>
        <TextField
          label={t('prefix')}
          hint={t('prefixHint')}
          autoComplete="off"
          error={create.form.formState.errors.prefix?.message}
          {...create.form.register('prefix')}
        />
        {(['firstNumber', 'lastNumber'] as const).map((name) => (
          <Controller
            key={name}
            control={create.form.control}
            name={name}
            render={({ field, fieldState }) => (
              <NumberField
                label={t(name)}
                name={field.name}
                ref={field.ref}
                onBlur={field.onBlur}
                value={field.value}
                onChange={field.onChange}
                error={fieldState.error?.message}
              />
            )}
          />
        ))}
        <Button variant="accent" type="submit" loading={create.isSubmitting}>
          {t('add')}
        </Button>
      </form>
    </section>
  );
}
