import { ARTICLE_LIST_MAX_DEPTH } from '@motorent/contracts/article-body';
import { Node } from '@tiptap/react';

const LIST_NAMES: readonly string[] = ['bulletList', 'orderedList'];

/**
 * A list item holds one paragraph and, below it, lists: no headings, callouts or images. The
 * stock item allows any block, which the api would refuse. Tab nests an item, down to the depth the
 * api allows.
 */
export const ArticleListItem = Node.create({
  name: 'listItem',
  content: 'paragraph (bulletList | orderedList)*',
  defining: true,

  parseHTML() {
    return [{ tag: 'li' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['li', HTMLAttributes, 0];
  },

  addKeyboardShortcuts() {
    return {
      Enter: () => this.editor.commands.splitListItem(this.name),
      Tab: () => {
        const { $from } = this.editor.state.selection;
        let depth = 0;
        for (let level = 0; level <= $from.depth; level += 1) {
          if (LIST_NAMES.includes($from.node(level).type.name)) depth += 1;
        }
        return depth < ARTICLE_LIST_MAX_DEPTH && this.editor.commands.sinkListItem(this.name);
      },
      'Shift-Tab': () => this.editor.commands.liftListItem(this.name),
    };
  },
});
