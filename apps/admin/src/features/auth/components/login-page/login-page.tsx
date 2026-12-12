import logoUrl from '@motorent/brand/logo/logo-mark.svg';
import { Navigate } from 'react-router';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { TextField } from '~/components/ui/text-field/text-field';
import { ColorModeToggle } from '~/lib/theme/color-mode-toggle';
import styles from './login-page.module.css';
import { useLoginPage } from './use-login-page';

/** ADM-AUTH01: sign in with username and password. */
export function LoginPage() {
  const t = useTranslations('auth');
  const { form, onSubmit, formError, isSubmitting, redirectTo, sessionExpired } = useLoginPage();
  const { errors } = form.formState;
  if (redirectTo !== null) {
    return <Navigate to={redirectTo} replace />;
  }
  return (
    <div className={styles.page}>
      <div className={styles.corner}>
        <ColorModeToggle />
      </div>
      <main className={styles.card}>
        <img src={logoUrl} alt="" className={styles.logo} />
        <h1 className={styles.title}>{t('title')}</h1>
        <p className={styles.subtitle}>{t('subtitle')}</p>
        {sessionExpired && (
          <p role="status" className={styles.notice}>
            {t('sessionExpired')}
          </p>
        )}
        <form className={styles.form} onSubmit={(event) => void onSubmit(event)} noValidate>
          <TextField
            label={t('username')}
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            error={errors.username?.message}
            {...form.register('username')}
          />
          <TextField
            label={t('password')}
            type="password"
            autoComplete="current-password"
            error={errors.password?.message}
            {...form.register('password')}
          />
          {formError !== null && (
            <p role="alert" className={styles.alert}>
              {formError}
            </p>
          )}
          <Button variant="accent" type="submit" loading={isSubmitting} className={styles.submit}>
            {t('submit')}
          </Button>
        </form>
      </main>
    </div>
  );
}
