import { shopValueKeySchema, shopValueRefSchema } from '@motorent/contracts/shop-values';
import {
  Node,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  type ReactNodeViewProps,
} from '@tiptap/react';
import styles from './shop-value-node.module.css';
import { useShopValueChip } from './use-shop-value-chip';

export const SHOP_VALUE_NODE_NAME = 'shopValue';

function ShopValueChip({ node, selected }: ReactNodeViewProps) {
  const ref = shopValueRefSchema.safeParse(node.attrs);
  const chip = useShopValueChip(ref.success ? ref.data : null);
  return (
    <NodeViewWrapper
      as="span"
      className={styles.chip}
      data-selected={selected || undefined}
      data-missing={chip.missing || undefined}
      contentEditable={false}
    >
      {chip.text}
    </NodeViewWrapper>
  );
}

/**
 * A number from A2 inside a sentence (a price, a distance, the opening hours). The article stores
 * which number it is, never its value: the site writes the value as the shop has it that day.
 */
export const ShopValue = Node.create({
  name: SHOP_VALUE_NODE_NAME,
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      key: {
        default: null,
        parseHTML: (element: HTMLElement) => {
          const key = shopValueKeySchema.safeParse(element.getAttribute('data-key'));
          return key.success ? key.data : null;
        },
        renderHTML: (attributes: Record<string, unknown>) => ({
          'data-key': String(attributes.key),
        }),
      },
      modelId: {
        default: null,
        parseHTML: (element: HTMLElement) => element.getAttribute('data-model-id'),
        renderHTML: (attributes: Record<string, unknown>) =>
          typeof attributes.modelId === 'string' ? { 'data-model-id': attributes.modelId } : {},
      },
    };
  },

  parseHTML() {
    return [{ tag: 'span[data-type="shopValue"][data-key]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['span', { ...HTMLAttributes, 'data-type': SHOP_VALUE_NODE_NAME }];
  },

  addNodeView() {
    return ReactNodeViewRenderer(ShopValueChip, { as: 'span' });
  },
});
