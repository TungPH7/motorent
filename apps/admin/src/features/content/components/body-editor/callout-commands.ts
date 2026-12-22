import { findWrapping } from '@tiptap/pm/transform';
import type { Editor } from '@tiptap/react';
import { CALLOUT_NODE_NAME, DEFAULT_CALLOUT_TONE } from './callout-node';

/**
 * Puts the blocks around the selection in a callout, or takes the callout the cursor is in apart
 * (its content stays). A callout wraps top-level blocks: the cursor may be deep inside a list, and
 * the whole list goes in. A heading cannot go in a callout, so a selection with one does nothing.
 */
export function toggleCallout(editor: Editor): boolean {
  return editor
    .chain()
    .focus()
    .command(({ state, tr }) => {
      const { $from, $to } = state.selection;
      for (let depth = $from.depth; depth > 0; depth -= 1) {
        const node = $from.node(depth);
        if (node.type.name === CALLOUT_NODE_NAME) {
          const start = $from.before(depth);
          tr.replaceWith(start, start + node.nodeSize, node.content);
          return true;
        }
      }
      const type = state.schema.nodes[CALLOUT_NODE_NAME];
      const range = $from.blockRange($to, (parent) => parent.type.name === 'doc');
      if (type === undefined || range === null) return false;
      const wrapping = findWrapping(range, type, { tone: DEFAULT_CALLOUT_TONE });
      if (wrapping === null) return false;
      tr.wrap(range, wrapping);
      return true;
    })
    .run();
}
