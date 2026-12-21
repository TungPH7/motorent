import { articleBodySchema, type ArticleBody } from '@motorent/contracts/article-body';
import type { Photo } from '@motorent/contracts/photos';
import type { ShopValueRef } from '@motorent/contracts/shop-values';
import { useEditor, type Editor } from '@tiptap/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'use-intl';
import { BODY_EMIT_DEBOUNCE_MS } from '~/config/app-config';
import { createAltFocusRequest } from './body-editor-context';
import { EDITOR_EXTENSIONS } from './editor-extensions';

export type EditorDialogName = 'link' | 'photos' | 'shopValue';

export interface BodyEditorArgs {
  value: ArticleBody;
  onChange: (body: ArticleBody) => void;
}

/**
 * The editor behind the body field. It tells the form about the user's edits only, as a body the
 * api accepts; it never calls `onChange` for its own start-up or for content the form replaced.
 * Typing is sent a moment after the last key, and at once when the editor loses focus (a click on
 * "Lưu nháp" blurs it first) or closes.
 */
export function useBodyEditor({ value, onChange }: BodyEditorArgs) {
  const t = useTranslations('content.fields');
  const [dialog, setDialog] = useState<EditorDialogName | null>(null);
  const [linkHref, setLinkHref] = useState('');
  const [altFocus] = useState(createAltFocusRequest);
  /** The form's value at the moment the editor had text it could not turn into a body. */
  const [refusedAt, setRefusedAt] = useState<ArticleBody | null>(null);

  // What the callbacks of the editor need now, without rebuilding the editor.
  const latest = useRef({ value, onChange });
  useEffect(() => {
    latest.current = { value, onChange };
  });
  /** The body the editor and the form agree on, as text. */
  const agreed = useRef(JSON.stringify(value));
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);

  /** Turns the text into the api's body and tells the form; a text that is not one is not sent. */
  const send = useCallback((current: Editor) => {
    const body = articleBodySchema.safeParse(current.getJSON());
    if (!body.success) {
      setRefusedAt(latest.current.value);
      return;
    }
    agreed.current = JSON.stringify(body.data);
    latest.current.onChange(body.data);
  }, []);
  const cancelPending = useCallback(() => {
    if (pending.current === null) return;
    clearTimeout(pending.current);
    pending.current = null;
  }, []);
  /** Sends the typing that is still waiting for its pause. */
  const flush = useCallback(
    (current: Editor) => {
      if (pending.current === null) return;
      cancelPending();
      send(current);
    },
    [cancelPending, send],
  );

  const editor = useEditor({
    extensions: EDITOR_EXTENSIONS,
    content: value,
    // The stylesheet of the editor is this app's own (body-editor.module.css).
    injectCSS: false,
    editorProps: {
      attributes: { role: 'textbox', 'aria-multiline': 'true', 'aria-label': t('body') },
    },
    onUpdate: ({ editor: current }) => {
      cancelPending();
      pending.current = setTimeout(() => {
        pending.current = null;
        send(current);
      }, BODY_EMIT_DEBOUNCE_MS);
    },
    onBlur: ({ editor: current }) => flush(current),
  });

  // Closing the editor (another tab, leaving the page) sends what was typed last.
  useEffect(
    () => () => {
      if (!editor.isDestroyed) flush(editor);
    },
    [editor, flush],
  );

  // A body that came from outside (a reload after a conflict) replaces the text, silently, and
  // drops typing that had not been sent: the reload asked for the other version.
  useEffect(() => {
    const key = JSON.stringify(value);
    if (key === agreed.current) return;
    agreed.current = key;
    cancelPending();
    editor.commands.setContent(value, { emitUpdate: false });
  }, [cancelPending, editor, value]);

  return {
    editor,
    dialog,
    linkHref,
    isRefused: refusedAt === value,
    open: (name: EditorDialogName) => {
      if (name === 'link') setLinkHref(String(editor.getAttributes('link').href ?? ''));
      setDialog(name);
    },
    close: () => setDialog(null),
    applyLink: (href: string) => {
      setDialog(null);
      const chain = editor.chain().focus();
      if (editor.state.selection.empty && !editor.isActive('link')) {
        // Nothing selected: the address is the text of the link.
        chain.insertContent({
          type: 'text',
          text: href,
          marks: [{ type: 'link', attrs: { href } }],
        });
      } else {
        chain.extendMarkRange('link').setLink({ href });
      }
      chain.run();
    },
    removeLink: () => {
      setDialog(null);
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
    },
    insertShopValue: (ref: ShopValueRef) => {
      setDialog(null);
      editor
        .chain()
        .focus()
        .insertContent({ type: 'shopValue', attrs: { key: ref.key, modelId: ref.modelId } })
        .run();
    },
    insertImage: (photo: Photo) => {
      setDialog(null);
      altFocus.request();
      editor
        .chain()
        .focus()
        .insertContent({ type: 'image', attrs: { photoId: photo.id, alt: '', caption: '' } })
        .run();
    },
    altFocus,
  };
}
