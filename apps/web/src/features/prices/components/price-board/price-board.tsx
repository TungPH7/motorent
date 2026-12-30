import type { PublicBikeModel } from '@motorent/contracts/public-site';
import { useTranslations } from 'next-intl';
import type { CSSProperties, ReactNode } from 'react';
import hidden from '~/components/visually-hidden/visually-hidden.module.css';
import { ROUTES } from '~/config/routes';
import { Link } from '~/i18n/navigation';
import tokens from '../price-page/price-tokens.module.css';
import { SectionHeading } from '../section-heading/section-heading';
import { SignPosts } from '../sign-posts/sign-posts';
import { BoardTiles } from './board-tiles';
import { useBoardView, type BoardColumn, type BoardPart } from './board-view';
import styles from './price-board.module.css';

const HEADING_ID = 'prices-list';

/**
 * Every bike's price for each plan and its deposit, on a reader board (approved drawing
 * "PricesPump", 29/12): black letters on clear tiles, held by rails. A wide screen has a row for each
 * bike; a phone has the bikes side by side, three to a board, so that nothing scrolls sideways.
 * Both are in the HTML, and the stylesheet shows the one that fits.
 */
export function PriceBoard({ models }: { models: readonly PublicBikeModel[] }) {
  const t = useTranslations('prices');
  const { caption, columns, bikes, boards, longestPrice, labelUnits } = useBoardView(models);
  return (
    <section
      aria-labelledby={HEADING_ID}
      className={styles.list}
      style={
        {
          '--board-price': longestPrice,
          '--board-label-units': labelUnits,
          '--board-bikes': bikes.length,
        } as CSSProperties
      }
    >
      <div className={styles.head}>
        <SectionHeading id={HEADING_ID}>{t('list.title')}</SectionHeading>
        <p className={styles.lead}>{t('list.lead')}</p>
      </div>
      <Board wide>
        <WideTable caption={caption} columns={columns} bikes={bikes} />
      </Board>
      {boards.map((part) => (
        <Board key={part.bikes[0]?.slug}>
          <NarrowTable {...part} columns={columns} />
        </Board>
      ))}
    </section>
  );
}

/** The dark frame on its two posts. */
function Board({ wide = false, children }: { wide?: boolean; children: ReactNode }) {
  return (
    <div className={`${styles.board} ${wide ? styles.wide : styles.narrow}`}>
      <SignPosts className={styles.posts} />
      <div className={styles.frame}>{children}</div>
    </div>
  );
}

interface TableProps extends Readonly<BoardPart> {
  columns: readonly BoardColumn[];
}

function WideTable({ caption, columns, bikes }: TableProps) {
  const t = useTranslations('prices');
  return (
    <table className={styles.table}>
      <caption className={hidden.hidden}>{caption}</caption>
      <thead>
        <tr>
          <th scope="col">
            <span className={hidden.hidden}>{t('bike')}</span>
          </th>
          {columns.map(({ key, label }) => (
            <th key={key} scope="col">
              <BoardTiles text={label} spoken={label} word />
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {bikes.map((bike) => (
          <tr key={bike.slug}>
            <th scope="row" className={tokens.palette} data-palette={bike.palette}>
              <Link href={ROUTES.bike(bike.slug)} className={styles.card}>
                {bike.fullName}
              </Link>
            </th>
            {bike.cells.map((cell, index) => (
              <td key={columns[index]?.key}>
                <BoardTiles {...cell} />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function NarrowTable({ caption, columns, bikes }: TableProps) {
  return (
    <table className={styles.table}>
      <caption className={hidden.hidden}>{caption}</caption>
      <thead>
        <tr>
          <td />
          {bikes.map((bike) => (
            <th
              key={bike.slug}
              scope="col"
              className={tokens.palette}
              data-palette={bike.palette}
              style={{ '--p-name-units': bike.nameUnits } as CSSProperties}
            >
              <Link href={ROUTES.bike(bike.slug)} className={styles.card}>
                {bike.brand && <span className={styles.brand}>{bike.brand} </span>}
                <span className={styles.name}>{bike.name}</span>
              </Link>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {columns.map(({ key, label }, index) => (
          <tr key={key}>
            <th scope="row">
              <span className={styles.label}>{label}</span>
            </th>
            {bikes.map(({ slug, cells }) => {
              const cell = cells[index];
              return <td key={slug}>{cell && <BoardTiles {...cell} />}</td>;
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
