import {
  BookOpen,
  ChartNoAxesCombined,
  ChevronRight,
  House,
  MapPin,
  MessageCircle,
  Palette,
  ReceiptText,
} from 'lucide-react';
import { Link } from 'react-router';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { PageHeader } from '~/components/ui/page-header/page-header';
import { ShopSettingsForm } from '../shop-settings-form/shop-settings-form';
import styles from './settings-page.module.css';
import { useSettingsPage } from './use-settings-page';

/** ADM-SET01: the shop's details, opening hours and delivery fee (owner only). */
export function SettingsPage() {
  const t = useTranslations();
  const { settings, isLoading, errorText, retry } = useSettingsPage();
  const links = [
    {
      to: '/settings/fees',
      icon: ReceiptText,
      title: t('fees.title'),
      hint: t('settings.feesHint'),
    },
    {
      to: '/settings/locations',
      icon: MapPin,
      title: t('locations.title'),
      hint: t('settings.locationsHint'),
    },
    {
      to: '/settings/home',
      icon: House,
      title: t('homeSettings.title'),
      hint: t('settings.homeHint'),
    },
    {
      to: '/settings/chat',
      icon: MessageCircle,
      title: t('chat.title'),
      hint: t('settings.chatHint'),
    },
    {
      to: '/settings/themes',
      icon: Palette,
      title: t('themes.title'),
      hint: t('settings.themesHint'),
    },
    {
      to: '/settings/measurement',
      icon: ChartNoAxesCombined,
      title: t('measurement.title'),
      hint: t('settings.measurementHint'),
    },
    {
      to: '/settings/books',
      icon: BookOpen,
      title: t('books.title'),
      hint: t('settings.booksHint'),
    },
  ];
  return (
    <section className={styles.page}>
      <PageHeader title={t('settings.title')} subtitle={t('settings.subtitle')} />
      <nav aria-label={t('settings.more')}>
        <ul className={styles.links}>
          {links.map(({ to, icon: Icon, title, hint }) => (
            <li key={to}>
              <Link to={to} className={styles.link}>
                <Icon aria-hidden="true" className={styles.linkIcon} />
                <span className={styles.linkText}>
                  <span className={styles.linkTitle}>{title}</span>
                  <span className={styles.linkHint}>{hint}</span>
                </span>
                <ChevronRight aria-hidden="true" className={styles.linkIcon} />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {isLoading && <p role="status">{t('common.loading')}</p>}
      {errorText !== null && (
        <div role="alert" className={styles.error}>
          <p>{errorText}</p>
          <Button variant="ghost" size="sm" onClick={retry}>
            {t('common.retry')}
          </Button>
        </div>
      )}
      {settings && <ShopSettingsForm settings={settings} />}
    </section>
  );
}
