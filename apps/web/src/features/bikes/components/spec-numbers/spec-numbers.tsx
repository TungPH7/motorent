import type { PublicBikeModel } from '@motorent/contracts/public-site';
import { useId } from 'react';
import page from '../bike-detail-page/bike-detail-page.module.css';
import { GiantLine } from './giant-line';
import styles from './spec-numbers.module.css';
import { useSpecNumbers } from './use-spec-numbers';

/**
 * How the bike rides and what licence it needs, then its numbers as a type poster: each giant line
 * as wide as the next, whatever it says.
 */
export function SpecNumbers({ model }: { model: PublicBikeModel }) {
  const { title, about, giants, rest } = useSpecNumbers(model);
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className={styles.panel}>
      <h2 id={titleId} className={page.heading}>
        {title}
      </h2>
      <p className={`${page.lead} ${styles.about}`}>{about}</p>
      {giants.length > 0 && (
        <dl className={styles.numbers}>
          {giants.map(({ key, name, value }) => (
            <div key={key} className={styles.line}>
              <dt className={styles.name}>{name}</dt>
              <dd className={styles.value}>
                <GiantLine text={value} />
              </dd>
            </div>
          ))}
          {rest.map(({ key, name, value }) => (
            <div key={key} className={styles.plain}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
