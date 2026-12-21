import { useEditorState, type Editor } from '@tiptap/react';
import { toggleCallout } from './callout-commands';
import { CALLOUT_NODE_NAME, isCalloutTone, type CalloutTone } from './callout-node';
import { HEADING_LEVELS } from './editor-extensions';

/** What the toolbar shows of the editor now: which marks and blocks are on, and what can be undone. */
export function useEditorToolbar(editor: Editor) {
  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => {
      const tone: unknown = current.getAttributes(CALLOUT_NODE_NAME).tone;
      return {
        paragraph: current.isActive('paragraph'),
        heading2: current.isActive('heading', { level: HEADING_LEVELS[0] }),
        heading3: current.isActive('heading', { level: HEADING_LEVELS[1] }),
        bold: current.isActive('bold'),
        italic: current.isActive('italic'),
        link: current.isActive('link'),
        bulletList: current.isActive('bulletList'),
        orderedList: current.isActive('orderedList'),
        callout: current.isActive(CALLOUT_NODE_NAME),
        tone: isCalloutTone(tone) ? tone : null,
        canUndo: current.can().undo(),
        canRedo: current.can().redo(),
      };
    },
  });

  const chain = () => editor.chain().focus();
  return {
    state,
    paragraph: () => chain().setParagraph().run(),
    heading: (level: (typeof HEADING_LEVELS)[number]) => chain().toggleHeading({ level }).run(),
    bold: () => chain().toggleBold().run(),
    italic: () => chain().toggleItalic().run(),
    bulletList: () => chain().toggleBulletList().run(),
    orderedList: () => chain().toggleOrderedList().run(),
    callout: () => toggleCallout(editor),
    setTone: (tone: CalloutTone) => chain().updateAttributes(CALLOUT_NODE_NAME, { tone }).run(),
    undo: () => chain().undo().run(),
    redo: () => chain().redo().run(),
  };
}
