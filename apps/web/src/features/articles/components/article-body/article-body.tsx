import type {
  ArticleBlock,
  ArticleBody as ArticleBodyContent,
  ArticleInline,
  ArticleList,
  ArticleMark,
} from '@motorent/contracts/article-body';
import { shopValueId } from '@motorent/contracts/shop-values';
import type { ShopValue, ShopValueRef } from '@motorent/contracts/shop-values';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Fragment, type ReactNode } from 'react';
import type { Locale } from '~/config/i18n';
import type { ChatSite } from '~/lib/chat/chat-buttons';
import { Link } from '~/i18n/navigation';
import { MapView } from '~/components/map/map-view/map-view';
import { shopValueText, type ShopValueLabels } from '~/lib/format/shop-value';
import { inlineText } from '~/lib/articles/plain-text';
import { hasVisibleInline } from '~/lib/articles/visible-inline';
import type { ArticlePhoto } from '~/lib/photos/article-photos';
import { ArticleChat } from '../article-chat/article-chat';
import { ArticleVideo } from '../article-video/article-video';
import styles from './article-body.module.css';
import { firstDrawnImage, linkKind, type ArticleImageNode } from './use-article-body';

/** A photo's width: about the reading column on a wide screen, the screen on a phone. */
const PHOTO_SIZES = '(min-width: 48rem) 42rem, 100vw';

/** How a page that draws a block itself has the block's own content drawn. */
export interface BodyPen {
  inline: (content: readonly ArticleInline[]) => ReactNode;
  blocks: (content: readonly ArticleBlock[]) => ReactNode;
  /** The words alone, a number of the shop as the page writes it. */
  words: (content: readonly ArticleInline[]) => string;
}

export interface ArticleBodyProps {
  body: ArticleBodyContent;
  /** The article's photos by id, already as the site serves them. */
  photos: Record<string, ArticlePhoto>;
  /** The shop's numbers by `shopValueId`. */
  shopValues: Record<string, ShopValue | null>;
  locale: Locale;
  /**
   * Whether the first image is fetched at once (the page's LCP). Off where something else on the
   * page is the LCP, or the body starts closed.
   */
  prioritizeFirstImage?: boolean;
  /** The shop's chat apps, for the chat buttons block; without it that block draws nothing. */
  chatSite?: ChatSite | null;
  /** The page's own class for the body, in place of the articles' look. */
  className?: string | undefined;
  /**
   * Draws a top-level block in the page's own way (guide-body); undefined leaves it to the
   * articles' way.
   */
  drawBlock?: (block: ArticleBlock, pen: BodyPen) => ReactNode | undefined;
}

function Mark({ mark, children }: { mark: ArticleMark; children: ReactNode }) {
  switch (mark.type) {
    case 'bold':
      return <strong>{children}</strong>;
    case 'italic':
      return <em>{children}</em>;
    case 'link': {
      const { href } = mark.attrs;
      switch (linkKind(href)) {
        case 'internal':
          return <Link href={href}>{children}</Link>;
        case 'external':
          return (
            <a href={href} rel="noopener">
              {children}
            </a>
          );
        case 'plain':
          return <a href={href}>{children}</a>;
      }
    }
  }
}

/** The article as React elements, walked from its JSON: text is always text, never HTML. */
export function ArticleBody({
  body,
  photos,
  shopValues,
  locale,
  prioritizeFirstImage = true,
  chatSite = null,
  className = styles.body,
  drawBlock,
}: ArticleBodyProps) {
  const t = useTranslations('guides');
  const closed = useTranslations('footer')('closed');
  const labels: ShopValueLabels = {
    closed,
    distance: (km) => t('distanceKm', { km }),
    dayRange: (from, to) => t('dayRange', { from, to }),
    hoursGroup: (days, hours) => t('hoursGroup', { days, hours }),
  };
  const firstImage = firstDrawnImage(body, photos);

  const write = (ref: ShopValueRef) => shopValueText(shopValues[shopValueId(ref)], locale, labels);

  function inline(node: ArticleInline, index: number): ReactNode {
    switch (node.type) {
      case 'hardBreak':
        return <br key={index} />;
      case 'shopValue':
        return write(node.attrs);
      case 'text':
        return (node.marks ?? []).reduceRight<ReactNode>(
          (children, mark, markIndex) => (
            <Mark key={`${index}-${markIndex}`} mark={mark}>
              {children}
            </Mark>
          ),
          node.text,
        );
    }
  }

  function image(node: ArticleImageNode): ReactNode {
    const photo = photos[node.attrs.photoId];
    if (!photo) return null;
    const isFirst = prioritizeFirstImage && node === firstImage;
    const loading = {
      loading: isFirst ? ('eager' as const) : ('lazy' as const),
      ...(isFirst && { fetchPriority: 'high' as const }),
    };
    return (
      <figure className={styles.figure}>
        {photo.width !== null && photo.height !== null ? (
          <Image
            src={photo.src}
            alt={node.attrs.alt}
            width={photo.width}
            height={photo.height}
            sizes={PHOTO_SIZES}
            className={styles.photo}
            {...loading}
          />
        ) : (
          <div className={styles.frame}>
            <Image
              src={photo.src}
              alt={node.attrs.alt}
              fill
              sizes={PHOTO_SIZES}
              className={styles.cover}
              {...loading}
            />
          </div>
        )}
        {node.attrs.caption !== '' && <figcaption>{node.attrs.caption}</figcaption>}
      </figure>
    );
  }

  function list(node: ArticleList, key: number): ReactNode {
    const items = node.content.map((item, itemIndex) => (
      <li key={itemIndex}>{item.content.map((child, childIndex) => block(child, childIndex))}</li>
    ));
    return node.type === 'orderedList' ? (
      <ol key={key} start={node.attrs?.start}>
        {items}
      </ol>
    ) : (
      <ul key={key}>{items}</ul>
    );
  }

  function block(node: ArticleBlock, key: number): ReactNode {
    switch (node.type) {
      case 'paragraph':
        return node.content?.length ? <p key={key}>{node.content.map(inline)}</p> : null;
      case 'heading':
        if (!hasVisibleInline(node.content ?? [])) return null;
        return node.attrs.level === 2 ? (
          <h2 key={key}>{(node.content ?? []).map(inline)}</h2>
        ) : (
          <h3 key={key}>{(node.content ?? []).map(inline)}</h3>
        );
      case 'bulletList':
      case 'orderedList':
        return list(node, key);
      case 'callout':
        return (
          <aside key={key} role="note" data-tone={node.attrs.tone} className={styles.callout}>
            <p className={styles.tone}>{t(`tone.${node.attrs.tone}`)}</p>
            {node.content.map((child, index) => block(child, index))}
          </aside>
        );
      case 'image':
        return <Fragment key={key}>{image(node)}</Fragment>;
      case 'video':
        return (
          <ArticleVideo
            key={key}
            video={node}
            playLabel={t('video.play', { title: node.attrs.title })}
            prioritize={prioritizeFirstImage && node === firstImage}
          />
        );
      case 'chatButtons':
        return chatSite ? <ArticleChat key={key} site={chatSite} locale={locale} /> : null;
      case 'map':
        return (
          <MapView
            key={key}
            center={{ lat: node.attrs.lat, lng: node.attrs.lng }}
            zoom={node.attrs.zoom}
            caption={node.attrs.label}
          />
        );
    }
  }

  const pen: BodyPen = {
    inline: (content) => content.map(inline),
    blocks: (content) => content.map(block),
    words: (content) => inlineText(content, write),
  };
  return (
    <div className={className}>
      {body.content.map((node, index) => {
        const own = drawBlock?.(node, pen);
        return own === undefined ? block(node, index) : <Fragment key={index}>{own}</Fragment>;
      })}
    </div>
  );
}
