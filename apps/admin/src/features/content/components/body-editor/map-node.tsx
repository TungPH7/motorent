import {
  NodeViewWrapper,
  Node,
  ReactNodeViewRenderer,
  type ReactNodeViewProps,
} from '@tiptap/react';
import { ARTICLE_MAP_LABEL_MAX } from '@motorent/contracts/article-body';
import { MAP_ZOOM_CHOICES } from '@motorent/contracts/geo';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import styles from './map-node.module.css';
import { useMapView } from './use-map-view';

export const MAP_NODE_NAME = 'map';

function MapView({ node, updateAttributes, deleteNode, selected }: ReactNodeViewProps) {
  const t = useTranslations('content.editor.map');
  const zoom = Number(node.attrs.zoom);
  const view = useMapView({
    lat: Number(node.attrs.lat),
    lng: Number(node.attrs.lng),
    zoom,
    label: String(node.attrs.label),
    update: updateAttributes,
  });
  return (
    <NodeViewWrapper
      className={styles.map}
      data-selected={selected || undefined}
      contentEditable={false}
    >
      <label className={styles.field}>
        <span className={styles.label}>{t('label')}</span>
        <input
          className={styles.input}
          type="text"
          autoComplete="off"
          maxLength={ARTICLE_MAP_LABEL_MAX}
          value={view.label.text}
          onChange={view.label.change}
          onKeyDown={view.keepFormFromSubmitting}
        />
      </label>
      <p className={styles.point}>
        {view.point} · {view.zoomChoice === null ? zoom : t(`zooms.${view.zoomChoice}`)}
      </p>
      <div className={styles.actions}>
        <a className={styles.open} href={view.openUrl} target="_blank" rel="noopener noreferrer">
          {t('open')}
        </a>
        <Button variant="ghost" size="sm" onClick={() => deleteNode()}>
          {t('remove')}
        </Button>
      </div>
    </NodeViewWrapper>
  );
}

/**
 * A place on a map, as a block: a point, a zoom level and a label (each language writes its own).
 * A2 shows no map image: its policy does not let it load tiles, so it links to OpenStreetMap.
 */
export const ArticleMap = Node.create({
  name: MAP_NODE_NAME,
  group: 'block',
  atom: true,
  selectable: true,

  addAttributes() {
    const number = (name: string, attribute: string, fallback: number) => ({
      default: fallback,
      parseHTML: (element: HTMLElement) => {
        const value = Number(element.getAttribute(attribute));
        return Number.isFinite(value) ? value : fallback;
      },
      renderHTML: (attributes: Record<string, unknown>) => ({
        [attribute]: String(attributes[name]),
      }),
    });
    return {
      lat: number('lat', 'data-lat', 0),
      lng: number('lng', 'data-lng', 0),
      zoom: number('zoom', 'data-zoom', MAP_ZOOM_CHOICES.AREA),
      label: {
        default: '',
        parseHTML: (element: HTMLElement) => element.getAttribute('data-label') ?? '',
        renderHTML: (attributes: Record<string, unknown>) => ({
          'data-label': String(attributes.label),
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="map"][data-lat][data-lng]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', { ...HTMLAttributes, 'data-type': MAP_NODE_NAME }];
  },

  addNodeView() {
    return ReactNodeViewRenderer(MapView);
  },
});
