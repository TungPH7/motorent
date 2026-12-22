import { Node } from '@tiptap/react';

/**
 * A list item holds one paragraph and, below it, lists: no headings, callouts or images. The
 * stock item allows any block, which the api would refuse. Tab nests an item (`ListDepthLimit` holds the depth
 * to what the api allows).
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
      Tab: () => this.editor.commands.sinkListItem(this.name),
      'Shift-Tab': () => this.editor.commands.liftListItem(this.name),
    };
  },
});
