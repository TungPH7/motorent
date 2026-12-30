import type {
  ArticleBlock,
  ArticleBody as ArticleBodyContent,
} from '@motorent/contracts/article-body';
import { useTranslations } from 'next-intl';
import { MapView } from '~/components/map/map-view/map-view';
import type { GuideHeading } from '~/lib/articles/headings';
import { hasVisibleInline } from '~/lib/articles/visible-inline';
import { ArticleBody, type ArticleBodyProps, type BodyPen } from '../article-body/article-body';
import { Headline } from '../paper/headline';
import { HEADLINE_PLACES } from '../paper/headline-places';
import { GuideChat } from './guide-chat';
import styles from './guide-body.module.css';
import { RoadList } from './road-list';
import { headingPlaces } from './use-guide-body';

export interface GuideBodyProps extends Pick<
  ArticleBodyProps,
  'photos' | 'shopValues' | 'locale' | 'chatSite'
> {
  body: ArticleBodyContent;
  /** The sections of the body (lib/articles/headings), for their ids. */
  headings: readonly GuideHeading[];
}

/** The parts of a map in the paper's own look. */
const MAP_DRESS = { map: styles.map, frame: styles.frame, caption: styles.caption };

/**
 * A guide's text as the newspaper prints it: its numbered lists are roads, its warnings the box of a
 * roadworks sign, its sections carry the ids of the contents list. The policies and the
 * models' descriptions keep the articles' own look (article-body).
 */
export function GuideBody({ body, headings, chatSite = null, ...props }: GuideBodyProps) {
  const t = useTranslations('guides');
  const places = headingPlaces(body, headings);

  function drawBlock(block: ArticleBlock, pen: BodyPen) {
    switch (block.type) {
      case 'heading': {
        const content = block.content ?? [];
        const place = places.get(block);
        if (!place || !hasVisibleInline(content)) return null;
        return (
          <Headline
            as={place.as}
            id={place.id}
            title={pen.words(content)}
            place={block.attrs.level === 2 ? HEADLINE_PLACES.section : HEADLINE_PLACES.part}
            className={block.attrs.level === 2 ? styles.section : styles.part}
          >
            {pen.inline(content)}
          </Headline>
        );
      }
      case 'orderedList':
        return <RoadList list={block} pen={pen} />;
      case 'callout':
        return (
          <aside
            role="note"
            aria-label={t(`tone.${block.attrs.tone}`)}
            data-tone={block.attrs.tone}
            className={styles.note}
          >
            {pen.blocks(block.content)}
          </aside>
        );
      case 'map':
        return (
          <MapView
            center={{ lat: block.attrs.lat, lng: block.attrs.lng }}
            zoom={block.attrs.zoom}
            caption={block.attrs.label}
            dress={MAP_DRESS}
          />
        );
      case 'chatButtons':
        return chatSite && <GuideChat site={chatSite} locale={props.locale} />;
      default:
        return undefined;
    }
  }

  return (
    <ArticleBody
      {...props}
      body={body}
      className={styles.body}
      drawBlock={drawBlock}
      // The cover above it is the page's first photo.
      prioritizeFirstImage={false}
    />
  );
}
