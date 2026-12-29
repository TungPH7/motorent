import type { PublicArticle } from '@motorent/contracts/public-articles';
import type { PublicBikeModel } from '@motorent/contracts/public-site';
import Image from 'next/image';
import { useId, type ReactNode } from 'react';
import page from '../bike-detail-page/bike-detail-page.module.css';
import styles from './bike-about.module.css';
import { useBikeAbout } from './use-bike-about';

const PHOTO_SIZES = '(min-width: 80rem) 28rem, (min-width: 37.5rem) 50vw, 100vw';

export interface BikeAboutProps {
  model: PublicBikeModel;
  description: PublicArticle | null;
  /** The description's body, drawn by the page. */
  children: ReactNode;
}

/** What the shop writes about the model in its CMS, with the model's photos the poster leaves out. */
export function BikeAbout({ model, description, children }: BikeAboutProps) {
  const { title, photos } = useBikeAbout(model, description !== null);
  const titleId = useId();
  if (description === null && photos.length === 0) return null;
  return (
    <section aria-labelledby={titleId} className={styles.about}>
      <h2 id={titleId} className={`${page.heading} ${styles.title}`}>
        {title}
      </h2>
      {description !== null && (
        <div>
          <p className={`${page.lead} ${styles.lead}`}>{description.description}</p>
          {children}
        </div>
      )}
      {photos.length > 0 && (
        <ul role="list" className={styles.photos}>
          {photos.map(({ src, alt }) => (
            <li key={src} className={styles.photo}>
              <Image src={src} alt={alt} fill sizes={PHOTO_SIZES} className={styles.image} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
