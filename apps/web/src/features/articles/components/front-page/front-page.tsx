import type { PublicSite } from '@motorent/contracts/public-site';
import { ROUTES } from '~/config/routes';
// The paper's shared parts in one order on its three pages, this page's own styles after them: the
// build then cuts one stylesheet they share and one for each (scripts/check-stylesheets.mjs).
import { PaperSheet } from '../paper/paper-sheet';
import { BikeAd } from '../bike-ad/bike-ad';
import { GuidePager } from '../guide-pager/guide-pager';
import { GiantTitle } from '../paper/giant-title';
import { PhotoStory } from '../paper/photo-story';
import { Steady } from '../paper/steady';
import { LeadStory } from './lead-story';
import { ColourBlock } from './colour-block';
import { TopicBar } from './topic-bar';
import print from '../paper/paper-type.module.css';
import tokens from './front-tokens.module.css';
import styles from './front-page.module.css';
import { useFrontPage, type FrontPageInput } from './use-front-page';

export interface FrontPageProps extends FrontPageInput {
  site: Pick<PublicSite, 'delivery'>;
}

/** The photo's share of the sheet, by where its story stands (front-page.module.css). */
const BESIDE_SIZES = '(min-width: 90rem) 25rem, (min-width: 64rem) 28vw, 100vw';
const NARROW_SIZES = '(min-width: 90rem) 34rem, (min-width: 64rem) 38vw, 100vw';
const WIDE_SIZES = '(min-width: 90rem) 42rem, (min-width: 64rem) 47vw, 100vw';
const ALONE_SIZES = '(min-width: 90rem) 75rem, (min-width: 64rem) 84vw, 100vw';

/** Of two in a row the first, the newer, has the wide place. */
const rowSizes = (count: number, index: number): string =>
  count === 1 ? ALONE_SIZES : index === 0 ? WIDE_SIZES : NARROW_SIZES;

/**
 * The guides as a local newspaper (approved drawings PaperList and PaperToday): the newest guide
 * with a photo leads, those without one are printed on pages of their topic's colour, and the shop
 * has its own advertisement at the foot. A later page is laid out the same way.
 */
export function FrontPage({ site, ...input }: FrontPageProps) {
  const { list, models, boxes } = input;
  const view = useFrontPage(input);
  const beside = view.colour ? 'colour' : view.stories.length > 0 ? 'stories' : 'none';
  return (
    <PaperSheet tiles="green">
      <div className={tokens.tokens}>
        <GiantTitle title={view.title} className={styles.title} />
        <div className={styles.about}>
          <p className={print.text}>
            <Steady words={view.about} />
          </p>
          <p className={`${print.meta} ${styles.update}`}>{view.lastUpdate}</p>
        </div>
        <TopicBar label={view.topicsLabel} topics={view.topics} />
        <div className={styles.top} data-beside={beside}>
          <LeadStory guide={view.lead} beside={beside} />
          {view.colour && <ColourBlock {...view.colour} place="beside" parked={null} />}
          {view.stories.length > 0 && (
            <div className={styles.stories}>
              {view.stories.map((guide) => (
                <PhotoStory key={guide.id} guide={guide} sizes={BESIDE_SIZES} />
              ))}
            </div>
          )}
        </div>
        {view.photoRows.length > 0 && (
          <div className={styles.photoRows}>
            {view.photoRows.map((row) => (
              <div key={row[0]?.id} className={styles.photoRow} data-count={row.length}>
                {row.map((guide, index) => (
                  <PhotoStory key={guide.id} guide={guide} sizes={rowSizes(row.length, index)} />
                ))}
              </div>
            ))}
          </div>
        )}
        {view.colourRows.length > 0 && (
          <div className={styles.colourRows}>
            {view.colourRows.map((row) => (
              <div
                key={row[0]?.topic?.topic ?? 'none'}
                className={styles.colourRow}
                data-count={row.length}
              >
                {row.map((block, index) => (
                  <ColourBlock
                    key={block.topic?.topic ?? 'none'}
                    {...block}
                    place={index === 0 ? 'wide' : 'narrow'}
                    parked={view.parked}
                  />
                ))}
              </div>
            ))}
          </div>
        )}
        <div className={styles.foot}>
          <BikeAd models={models} delivery={site.delivery} boxes={boxes} />
        </div>
        <GuidePager page={list.page} pages={list.pages} hrefOf={ROUTES.guidesPage} />
      </div>
    </PaperSheet>
  );
}
