import { Plus } from 'lucide-react';
import { Link } from 'react-router';
import { ButtonLink } from '~/components/ui/button/button-link';
import { useTranslations } from 'use-intl';
import { Badge } from '~/components/ui/badge/badge';
import { Button } from '~/components/ui/button/button';
import { PageHeader } from '~/components/ui/page-header/page-header';
import styles from './users-page.module.css';
import { useUsersPage } from './use-users-page';

/** ADM-USER01: the shop's accounts (owner only). */
export function UsersPage() {
  const t = useTranslations();
  const { users, isLoading, errorText, retry, formatLastLogin } = useUsersPage();
  return (
    <section className={styles.page}>
      <PageHeader
        title={t('users.title')}
        subtitle={t('users.subtitle')}
        actions={
          <ButtonLink variant="accent" to="/users/new">
            <Plus aria-hidden="true" className={styles.addIcon} />
            {t('users.create')}
          </ButtonLink>
        }
      />
      {isLoading && <p role="status">{t('common.loading')}</p>}
      {errorText !== null && (
        <div role="alert" className={styles.error}>
          <p>{errorText}</p>
          <Button variant="ghost" size="sm" onClick={retry}>
            {t('common.retry')}
          </Button>
        </div>
      )}
      {users?.length === 0 && <p>{t('users.empty')}</p>}
      <ul className={styles.list}>
        {users?.map((user) => (
          <li key={user.id}>
            <Link to={`/users/${user.id}`} className={styles.card}>
              <span className={styles.name}>{user.displayName}</span>
              <span className={styles.username}>@{user.username}</span>
              <span className={styles.badges}>
                <Badge tone={user.role === 'OWNER' ? 'info' : 'neutral'}>
                  {t(`roles.${user.role}`)}
                </Badge>
                {!user.isActive && <Badge tone="bad">{t('users.disabled')}</Badge>}
              </span>
              <span className={styles.meta}>
                {user.lastLoginAt === null
                  ? t('users.never')
                  : t('users.lastLogin', { time: formatLastLogin(user.lastLoginAt) })}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
