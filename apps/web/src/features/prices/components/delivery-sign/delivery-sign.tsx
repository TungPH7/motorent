import type { PublicSite } from '@motorent/contracts/public-site';
import { useTranslations } from 'next-intl';
import { ContactLink } from '~/components/contact-link/contact-link';
import { MapFigure } from '~/components/map/map-view/map-figure';
import mapStyles from '~/components/map/map-view/map-view.module.css';
import type { Locale } from '~/config/i18n';
import { DELIVERY_MAP_ZOOM } from '~/config/map';
import { siteChatButtons } from '~/lib/chat/site-chat-buttons';
import { deliveryRuleView, type DeliveryRuleView } from '~/lib/format/delivery';
import { formatVnd } from '~/lib/format/money';
import { roadSign, type RoadSignLine } from '~/lib/prices/road-sign';
import { ParkedBike, type ParkedBikeProps } from '../parked-bike/parked-bike';
import { SectionHeading, SectionText } from '../section-heading/section-heading';
import { SignPosts } from '../sign-posts/sign-posts';
import styles from './delivery-sign.module.css';

const HEADING_ID = 'prices-delivery';

export interface DeliverySignProps {
  site: PublicSite;
  locale: Locale;
  /** Waits by the sign on a wide screen when there is no map. */
  bike?: ParkedBikeProps | undefined;
}

/**
 * What delivery costs, on a blue road sign (approved drawing "PricesPump", 29/12), beside the map
 * with the shop. Without the shop's place the sign grows, with a bike beside it and a way to ask
 * ("PricesPumpNoMap"). Nothing while the shop has no delivery rule.
 */
export function DeliverySign({ site, locale, bike }: DeliverySignProps) {
  const t = useTranslations('prices.delivery');
  const rule = deliveryRuleView(site.delivery);
  if (rule === null) return null;
  const { mapPoint } = site;
  return (
    <section
      aria-labelledby={HEADING_ID}
      className={styles.panel}
      data-map={mapPoint !== null || undefined}
    >
      <div className={styles.side}>
        <div className={styles.words}>
          <SectionHeading id={HEADING_ID}>{t('title')}</SectionHeading>
          <SectionText>
            <RuleWords rule={rule} />
          </SectionText>
          {mapPoint === null && <AskHotel site={site} locale={locale} />}
        </div>
        {mapPoint === null && bike && (
          <div className={styles.bike}>
            <ParkedBike {...bike} />
          </div>
        )}
        <div className={styles.stand}>
          <SignPosts className={styles.posts} />
          <dl className={styles.sign}>
            {roadSign(site.delivery).map((line) => (
              <SignLine key={line.kind === 'km' ? line.km : line.kind} line={line} />
            ))}
          </dl>
        </div>
      </div>
      {mapPoint !== null && <ShopMap center={mapPoint} locale={locale} />}
    </section>
  );
}

function RuleWords({ rule }: { rule: DeliveryRuleView }) {
  const t = useTranslations('prices.delivery');
  switch (rule.key) {
    case 'delivery':
      return t('rule', { freeKm: rule.freeKm, perKm: formatVnd(rule.perKmVnd) });
    case 'deliveryPaid':
      return t('paid', { perKm: formatVnd(rule.perKmVnd) });
    case 'deliveryAlwaysFree':
      return t('alwaysFree');
  }
}

function SignLine({ line }: { line: RoadSignLine }) {
  const t = useTranslations('prices.delivery');
  const tGuides = useTranslations('guides');
  const [distance, fee] = (() => {
    switch (line.kind) {
      case 'upTo':
        return [t('upTo', { freeKm: line.freeKm }), t('free')];
      case 'km':
        return [tGuides('distanceKm', { km: line.km }), formatVnd(line.feeVnd)];
      case 'always':
        return [t('toHotel'), t('free')];
    }
  })();
  return (
    <div className={styles.line}>
      <dt>{distance}</dt>
      <dd>{fee}</dd>
    </div>
  );
}

/** A guest who cannot tell the distance sends the hotel's name, in the shop's first chat app with a link. */
function AskHotel({ site, locale }: Pick<DeliverySignProps, 'site' | 'locale'>) {
  const t = useTranslations('prices.delivery');
  const chat = siteChatButtons(site, locale, t('askHotelPrefill')).main.find(
    ({ href }) => href !== null,
  );
  if (!chat?.href) return null;
  return (
    <ContactLink
      method={chat.app}
      href={chat.href}
      target="_blank"
      rel="noopener noreferrer"
      className={styles.link}
    >
      {t('askHotel')}
    </ContactLink>
  );
}

/**
 * The site's map figure in this section's own styles: dimmed by night from outside its frame, so
 * that Google's own colours, words and controls stay.
 */
function ShopMap({
  center,
  locale,
}: {
  center: NonNullable<PublicSite['mapPoint']>;
  locale: Locale;
}) {
  const t = useTranslations('prices.delivery');
  const tMap = useTranslations('map');
  return (
    <MapFigure
      center={center}
      zoom={DELIVERY_MAP_ZOOM}
      locale={locale}
      caption={
        <>
          <span className={styles.long}>{t('pin')}</span>
          <span className={styles.short}>{t('pinShort')}</span>
        </>
      }
      labels={{ open: tMap('open'), frame: tMap('frame') }}
      styles={{ ...styles, embed: mapStyles.embed }}
    />
  );
}
