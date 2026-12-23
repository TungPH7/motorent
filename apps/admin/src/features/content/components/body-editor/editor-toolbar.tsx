import type { Editor } from '@tiptap/react';
import {
  Bold,
  BadgeDollarSign,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Info,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  MapPin,
  MessageCircle,
  Pilcrow,
  Redo2,
  Undo2,
  Video,
  type LucideIcon,
} from 'lucide-react';
import { useId, type MouseEvent } from 'react';
import { useTranslations } from 'use-intl';
import { CALLOUT_TONES } from './callout-node';
import styles from './editor-toolbar.module.css';
import { useEditorToolbar } from './use-editor-toolbar';

export interface EditorToolbarProps {
  editor: Editor;
  /** Photos need a saved article: false until its first save. */
  canAddImage: boolean;
  onLink: () => void;
  onImage: () => void;
  onVideo: () => void;
  onMap: () => void;
  onChatButtons: () => void;
  onShopValue: () => void;
}

/** A press on a tool does not take the focus from the text: the keyboard stays up, the selection stays. */
const keepFocus = (event: MouseEvent) => event.preventDefault();

interface ToolButtonProps {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  /** Set for a button that switches something on and off. */
  pressed?: boolean;
  disabled?: boolean;
  describedBy?: string;
}

function ToolButton({
  label,
  icon: Icon,
  onClick,
  pressed,
  disabled,
  describedBy,
}: ToolButtonProps) {
  return (
    <button
      type="button"
      className={styles.button}
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      aria-describedby={describedBy}
      disabled={disabled}
      onMouseDown={keepFocus}
      onClick={onClick}
    >
      <Icon aria-hidden className={styles.icon} />
    </button>
  );
}

/**
 * One row of tools that scrolls sideways on a phone and sticks to the top while the text scrolls.
 */
export function EditorToolbar({
  editor,
  canAddImage,
  onLink,
  onImage,
  onVideo,
  onMap,
  onChatButtons,
  onShopValue,
}: EditorToolbarProps) {
  const t = useTranslations('content.editor.toolbar');
  const hintId = useId();
  const toolbar = useEditorToolbar(editor);
  const { state } = toolbar;
  return (
    <div className={styles.wrap}>
      <div role="group" aria-label={t('label')} className={styles.toolbar}>
        <ToolButton
          label={t('paragraph')}
          icon={Pilcrow}
          pressed={state.paragraph}
          onClick={toolbar.paragraph}
        />
        <ToolButton
          label={t('heading2')}
          icon={Heading2}
          pressed={state.heading2}
          onClick={() => toolbar.heading(2)}
        />
        <ToolButton
          label={t('heading3')}
          icon={Heading3}
          pressed={state.heading3}
          onClick={() => toolbar.heading(3)}
        />
        <ToolButton label={t('bold')} icon={Bold} pressed={state.bold} onClick={toolbar.bold} />
        <ToolButton
          label={t('italic')}
          icon={Italic}
          pressed={state.italic}
          onClick={toolbar.italic}
        />
        <ToolButton label={t('link')} icon={LinkIcon} pressed={state.link} onClick={onLink} />
        <ToolButton
          label={t('bulletList')}
          icon={List}
          pressed={state.bulletList}
          onClick={toolbar.bulletList}
        />
        <ToolButton
          label={t('orderedList')}
          icon={ListOrdered}
          pressed={state.orderedList}
          onClick={toolbar.orderedList}
        />
        <ToolButton
          label={t('callout')}
          icon={Info}
          pressed={state.callout}
          onClick={toolbar.callout}
        />
        {state.callout && (
          <span role="group" aria-label={t('toneLabel')} className={styles.tones}>
            {CALLOUT_TONES.map((tone) => (
              <button
                key={tone}
                type="button"
                className={styles.tone}
                aria-pressed={state.tone === tone}
                onMouseDown={keepFocus}
                onClick={() => toolbar.setTone(tone)}
              >
                {t(`tone.${tone}`)}
              </button>
            ))}
          </span>
        )}
        <ToolButton
          label={t('image')}
          icon={ImageIcon}
          disabled={!canAddImage}
          describedBy={canAddImage ? undefined : hintId}
          onClick={onImage}
        />
        <ToolButton label={t('video')} icon={Video} onClick={onVideo} />
        <ToolButton label={t('map')} icon={MapPin} onClick={onMap} />
        <ToolButton label={t('chatButtons')} icon={MessageCircle} onClick={onChatButtons} />
        <ToolButton label={t('shopValue')} icon={BadgeDollarSign} onClick={onShopValue} />
        <ToolButton
          label={t('undo')}
          icon={Undo2}
          disabled={!state.canUndo}
          onClick={toolbar.undo}
        />
        <ToolButton
          label={t('redo')}
          icon={Redo2}
          disabled={!state.canRedo}
          onClick={toolbar.redo}
        />
      </div>
      {!canAddImage && (
        <p id={hintId} className={styles.hint}>
          {t('imageNeedsSave')}
        </p>
      )}
    </div>
  );
}
