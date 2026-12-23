import { articleBodySchema, type ArticleBody } from '@motorent/contracts/article-body';
import type { Photo } from '@motorent/contracts/photos';
import type { ShopValueRef } from '@motorent/contracts/shop-values';
import { NodeSelection } from '@tiptap/pm/state';
import { useEditor, type Editor, type JSONContent } from '@tiptap/react';
import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'use-intl';
import { BODY_EMIT_DEBOUNCE_MS } from '~/config/app-config';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { BodyFlushContext } from '../../model/body-flush';
import { YOUTUBE_PROVIDER } from '@motorent/contracts/youtube';
import { createAltFocusRequest } from './body-editor-context';
import { EDITOR_EXTENSIONS } from './editor-extensions';
import type { MapChoice } from './use-map-dialog';

export type EditorDialogName = 'link' | 'photos' | 'video' | 'map' | 'shopValue';

/**
 * Puts a node at the cursor. A selected block (an image, video, map or chat buttons) is not
 * replaced: the new node goes after it. Selected text is replaced, as typing over it would.
 */
function insertNode(editor: Editor, node: JSONContent) {
  const { selection } = editor.state;
  const chain = editor.chain().focus();
  if (selection instanceof NodeSelection && selection.node.isAtom) {
    chain.insertContentAt(selection.to, node);
  } else {
    chain.insertContent(node);
  }
  chain.run();
}

export interface BodyEditorArgs {
  value: ArticleBody;
  onChange: (body: ArticleBody) => void;
}

/**
 * The editor behind the body field. It tells the form about the user's edits only, as a body the
 * api accepts; it never calls `onChange` for its own start-up or for content the form replaced.
 * Typing is sent a moment after the last key, and at once when the focus leaves the editor (the
 * photo boxes included), when it closes, and when the form asks (`BodyFlushContext`: save, preview,
 * leaving the page). Text that is not a valid body is kept in the editor and said so until it is
 * fixed or replaced from outside; the form refuses to save meanwhile.
 */
export function useBodyEditor({ value, onChange }: BodyEditorArgs) {
  const t = useTranslations('content.fields');
  const dynamic = useDynamicTranslations();
  const bodyFlush = useContext(BodyFlushContext);
  const [dialog, setDialog] = useState<EditorDialogName | null>(null);
  const [linkHref, setLinkHref] = useState('');
  const [altFocus] = useState(createAltFocusRequest);
  /** Why the editor holds text it could not turn into a body (a `validation` key, or none). */
  const [refusal, setRefusal] = useState<{ key: string | null } | null>(null);
  const refused = useRef(false);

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
      const custom = body.error.issues.find((issue) => issue.code === 'custom');
      const key: unknown = custom?.params?.key;
      refused.current = true;
      setRefusal({ key: typeof key === 'string' ? key : null });
      return;
    }
    refused.current = false;
    setRefusal(null);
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

  useEffect(
    () =>
      bodyFlush.register({
        flush: () => flush(editor),
        isRefused: () => refused.current,
      }),
    [bodyFlush, editor, flush],
  );

  // A body that came from outside (a reload after a conflict) replaces the text, silently, and
  // drops typing that had not been sent: the reload asked for the other version.
  useEffect(() => {
    const key = JSON.stringify(value);
    if (key === agreed.current) return;
    agreed.current = key;
    cancelPending();
    refused.current = false;
    setRefusal(null);
    editor.commands.setContent(value, { emitUpdate: false });
  }, [cancelPending, editor, value]);

  return {
    editor,
    dialog,
    linkHref,
    /** Sends typing that waits for its pause, now. */
    flush: () => flush(editor),
    /** What to tell the user about text the editor could not send; null when there is none. */
    refusal:
      refusal === null
        ? null
        : refusal.key !== null && dynamic.has(`validation.${refusal.key}`)
          ? dynamic(`validation.${refusal.key}`)
          : t('bodyInvalid'),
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
      insertNode(editor, { type: 'shopValue', attrs: { key: ref.key, modelId: ref.modelId } });
    },
    insertVideo: ({ videoId, title }: { videoId: string; title: string }) => {
      setDialog(null);
      insertNode(editor, { type: 'video', attrs: { provider: YOUTUBE_PROVIDER, videoId, title } });
    },
    insertMap: ({ lat, lng, zoom, label }: MapChoice) => {
      setDialog(null);
      insertNode(editor, { type: 'map', attrs: { lat, lng, zoom, label } });
    },
    insertChatButtons: () => {
      insertNode(editor, { type: 'chatButtons' });
    },
    insertImage: (photo: Photo) => {
      setDialog(null);
      altFocus.request();
      insertNode(editor, { type: 'image', attrs: { photoId: photo.id, alt: '', caption: '' } });
    },
    altFocus,
  };
}
