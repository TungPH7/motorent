import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router';
import { useTranslations } from 'use-intl';
import { Card } from '~/components/ui/card/card';
import { ApiTokensCard } from './api-tokens-card/api-tokens-card';
import { CreateUserForm } from './create-user-form';
import { EditUserForm } from './edit-user-form';
import { ResetPasswordCard } from './reset-password-card';
import styles from './user-form-page.module.css';
import { useUserFormPage } from './use-user-form-page';

/** ADM-USER02: create an account (/users/new) or edit one (/users/:id). */
export function UserFormPage() {
  const t = useTranslations();
  const { mode, user, isLoading } = useUserFormPage();
  return (
    <section className={styles.page}>
      <Link to="/users" className={styles.back}>
        <ArrowLeft aria-hidden="true" className={styles.backIcon} />
        {t('users.back')}
      </Link>
      <h1 className={styles.title}>
        {mode === 'create' ? t('users.createTitle') : t('users.editTitle')}
      </h1>
      {mode === 'create' && (
        <Card>
          <CreateUserForm />
        </Card>
      )}
      {mode === 'edit' && isLoading && <p role="status">{t('common.loading')}</p>}
      {mode === 'edit' && !isLoading && !user && <p role="alert">{t('users.notFound')}</p>}
      {mode === 'edit' && user && (
        <>
          <Card title={`${user.displayName} · @${user.username}`}>
            <EditUserForm user={user} />
          </Card>
          <ResetPasswordCard user={user} />
          {/* The route is owner-only, so whoever sees this page is the owner. */}
          {user.role === 'WRITER' && <ApiTokensCard user={user} />}
        </>
      )}
    </section>
  );
}
