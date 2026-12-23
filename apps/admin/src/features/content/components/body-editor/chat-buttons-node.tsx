import {
  NodeViewWrapper,
  Node,
  ReactNodeViewRenderer,
  type ReactNodeViewProps,
} from '@tiptap/react';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import styles from './chat-buttons-node.module.css';

export const CHAT_BUTTONS_NODE_NAME = 'chatButtons';

function ChatButtonsView({ deleteNode, selected }: ReactNodeViewProps) {
  const t = useTranslations('content.editor.chatButtons');
  return (
    <NodeViewWrapper
      className={styles.chat}
      data-selected={selected || undefined}
      contentEditable={false}
    >
      <p className={styles.summary}>{t('summary')}</p>
      <Button variant="ghost" size="sm" onClick={() => deleteNode()}>
        {t('remove')}
      </Button>
    </NodeViewWrapper>
  );
}

/**
 * The chat buttons of the shop (WhatsApp, and the chat app of the reader's language) as a block.
 * It has no settings: the site decides what the buttons are.
 */
export const ArticleChatButtons = Node.create({
  name: CHAT_BUTTONS_NODE_NAME,
  group: 'block',
  atom: true,
  selectable: true,

  parseHTML() {
    return [{ tag: 'div[data-type="chat-buttons"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', { ...HTMLAttributes, 'data-type': 'chat-buttons' }];
  },

  addNodeView() {
    return ReactNodeViewRenderer(ChatButtonsView);
  },
});
