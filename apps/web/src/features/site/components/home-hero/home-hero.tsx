import type { PublicBikeModel, PublicSite } from '@motorent/contracts/public-site';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { ThemeDecor } from '~/components/theme-decor/theme-decor';
import type { Locale } from '~/config/i18n';
import { ROUTES } from '~/config/routes';
import { Link } from '~/i18n/navigation';
import { RingChatButton } from '../ring-chat-button/ring-chat-button';
import styles from './home-hero.module.css';
import { HERO_BIKE_SIZES, HERO_TALL_MEDIA, HERO_WIDE_MEDIA, useHomeHero } from './use-home-hero';

/** The hero's id: the chat dock gives way to it while it is on screen (app/[locale]/page.tsx). */
export const HOME_HERO_ID = 'home-hero';
const TITLE_ID = 'home-hero-title';

/** The red stroke under the title, drawn by hand (round 5). */
const SWOOSH_VIEW_BOX = '0 0 330 22';
const SWOOSH_PATH = 'M4 14 C 60 4, 120 20, 180 10 S 290 6, 326 12';

export interface HomeHeroProps {
  site: PublicSite;
  models: readonly PublicBikeModel[];
  locale: Locale;
  now: Date;
}

/**
 * The home page's hero (spec §5.8, round 5): the owner's rider photo on a rounded stage, the title
 * (the LCP, in the server's HTML, never hidden or moved) and the lead over it; the price card in a
 * notch at the bottom start, the ring chat button in one at the bottom end. Without a rider photo
 * the stage shows the hero model's photo beside the text, as before; it is never a living photo
 * (the island section has the page's one canvas, §5.7.1).
 */
export function HomeHero({ site, models, locale, now }: HomeHeroProps) {
  const t = useTranslations('home');
  const tGreeting = useTranslations('themes.greeting');
  const tBikes = useTranslations('bikes');
  const tNav = useTranslations('nav');
  const view = useHomeHero({ site, models, locale, now });
  const scene = view.photo ? 'rider' : view.bike ? 'bike' : 'text';
  return (
    <section
      id={HOME_HERO_ID}
      className={styles.hero}
      data-scene={scene}
      data-photo-only={view.photo?.only ?? undefined}
      aria-labelledby={TITLE_ID}
    >
      <div className={styles.stage}>
        {view.photo && (
          <>
            <picture>
              <source media={HERO_TALL_MEDIA} {...view.photo.tall} />
              <source media={HERO_WIDE_MEDIA} {...view.photo.wide} />
              {/* Decorative: the title says what the page is. */}
              <img {...view.photo.img} alt="" className={styles.photo} />
            </picture>
            <div className={styles.scrim} />
          </>
        )}
        <ThemeDecor theme={site.activeTheme} />
      </div>
      <div className={styles.copy}>
        <div className={styles.headline}>
          {site.activeTheme && <p className={styles.greeting}>{tGreeting(site.activeTheme)}</p>}
          <h1 id={TITLE_ID} className={styles.title}>
            {t('title')}
          </h1>
          <svg
            className={styles.swoosh}
            viewBox={SWOOSH_VIEW_BOX}
            aria-hidden="true"
            focusable="false"
          >
            <path d={SWOOSH_PATH} />
          </svg>
        </div>
        <p className={styles.lead}>{t('lead')}</p>
      </div>
      {view.bike && (
        <div className={styles.bike}>
          <Image
            src={view.bike.src}
            alt={view.bike.alt}
            fill
            sizes={HERO_BIKE_SIZES}
            loading="eager"
            fetchPriority="high"
            className={styles.bikePhoto}
          />
        </div>
      )}
      <div className={styles.card}>
        {view.price && (
          <p className={styles.price}>
            {t.rich('heroPrice', {
              price: view.price,
              amount: (chunks) => <strong className={styles.amount}>{chunks}</strong>,
            })}
            {view.estimate && (
              <>
                {' '}
                <span>{view.estimate}</span>
              </>
            )}
          </p>
        )}
        {view.availableToday && (
          <p className={styles.status}>
            <span className={styles.dot} aria-hidden="true" />
            {tBikes('status.availableToday')}
          </p>
        )}
        <div className={styles.actions}>
          <Link href={ROUTES.bikes} className={styles.primary}>
            {t('seeBikes')}
          </Link>
          <Link href={ROUTES.prices} className={styles.secondary}>
            {tNav('prices')}
          </Link>
        </div>
      </div>
      <div className={styles.ring}>
        <RingChatButton site={site} locale={locale} />
      </div>
    </section>
  );
}
