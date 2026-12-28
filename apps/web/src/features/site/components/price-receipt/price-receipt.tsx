'use client';

import { MapFigure, type MapFigureStyles } from '~/components/map/map-view/map-figure';
import { ROUTES } from '~/config/routes';
import { Link } from '~/i18n/navigation';
import { storyObjectHref, type StoryObjectId } from '~/lib/story/story-object-ids';
import styles from './price-receipt.module.css';
import { usePriceReceiptView, type PriceReceiptProps } from './use-price-receipt-view';

/** The map's figure in the frame's own styles, on paper. */
const MAP_STYLES: MapFigureStyles = {
  map: styles.map,
  frame: styles.picture,
  embed: styles.embed,
  caption: styles.caption,
};

/**
 * Frame 6, prices and delivery (spec §5.4 row 6, board StoryB): a thermal receipt lists each
 * model's day, week and month prices, the delivery fee and the free late return; beside it (below
 * it on a phone) a map of the shop on paper, a note on how far delivery is free, and the link
 * to every price. Without the map, the receipt takes its place. The barcode
 * and the arrow are for the eye only.
 */
export function PriceReceipt({ spriteUrl, ...props }: PriceReceiptProps & { spriteUrl: string }) {
  const { title, lead, shopName, heading, currency, thanks, map, seePrices } = props;
  const { titleId, entries, foot, lineStyle, receiptStyle } = usePriceReceiptView(props);
  const object = (id: StoryObjectId) => storyObjectHref(spriteUrl, id);
  const leader = <span className={styles.leader} aria-hidden="true" />;

  return (
    <section className={styles.frame} aria-labelledby={titleId}>
      <div className={styles.stage} data-map={map ? 'shown' : 'none'}>
        <div className={styles.head}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <p className={styles.lead}>{lead}</p>
        </div>
        <div className={styles.receipt} style={receiptStyle} data-receipt="">
          <div className={styles.roll}>
            <p className={`${styles.line} ${styles.shop}`} style={lineStyle(0)}>
              {shopName}
            </p>
            <p className={`${styles.line} ${styles.small} ${styles.heading}`} style={lineStyle(1)}>
              {heading}
            </p>
            <dl className={styles.list}>
              {entries.map(({ label, value, unit, rows, fee, line }) => (
                <div key={line} className={fee ? `${styles.entry} ${styles.fee}` : styles.entry}>
                  <dt className={`${styles.line} ${styles.term}`} style={lineStyle(line)}>
                    {label}
                  </dt>
                  <dd className={`${styles.line} ${styles.value}`} style={lineStyle(line)}>
                    {leader}
                    <span className={styles.price}>
                      {value}
                      {unit && (
                        <>
                          {' '}
                          <span className={styles.unit} data-unit="">
                            {unit}
                          </span>
                        </>
                      )}
                    </span>
                  </dd>
                  {rows.map((row, index) => (
                    <dd
                      key={row.label}
                      className={`${styles.line} ${styles.value} ${styles.row}`}
                      style={lineStyle(line + 1 + index)}
                    >
                      <span>{row.label}</span>
                      {leader}
                      <span className={styles.price}>{row.price}</span>
                    </dd>
                  ))}
                </div>
              ))}
            </dl>
            <p className={`${styles.line} ${styles.small}`} style={lineStyle(foot)}>
              {currency}
            </p>
            <svg
              className={`${styles.line} ${styles.barcode}`}
              style={lineStyle(foot + 1)}
              viewBox="0 0 190 38"
              aria-hidden="true"
              focusable="false"
            >
              <use href={object('barcode')} />
            </svg>
            <p className={`${styles.line} ${styles.thanks}`} style={lineStyle(foot + 2)}>
              {thanks}
            </p>
          </div>
        </div>
        <div className={styles.aside}>
          {map && (
            <>
              <div className={styles.paper}>
                <MapFigure
                  center={map.center}
                  zoom={map.zoom}
                  locale={map.locale}
                  caption={map.caption}
                  labels={map.labels}
                  styles={MAP_STYLES}
                />
              </div>
              <p className={styles.note}>
                <svg
                  className={styles.pointer}
                  viewBox="0 0 60 44"
                  aria-hidden="true"
                  focusable="false"
                >
                  <use href={object('marker-arrow')} />
                </svg>
                {map.note}
              </p>
              <p className={styles.farther}>{map.farther}</p>
            </>
          )}
          <Link href={ROUTES.prices} className={styles.all}>
            {seePrices}
            <svg className={styles.arrow} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <use href={object('arrow')} />
            </svg>
          </Link>
        </div>
      </div>
    </section>
  );
}
