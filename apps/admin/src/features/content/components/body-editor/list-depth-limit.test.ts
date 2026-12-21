import {
  ARTICLE_LIST_MAX_DEPTH,
  articleBodySchema,
  listDepth,
} from '@motorent/contracts/article-body';
import { Editor, type JSONContent } from '@tiptap/react';
import { afterEach, describe, expect, it } from 'vitest';
import { EDITOR_EXTENSIONS } from './editor-extensions';

const para = (text: string): JSONContent => ({
  type: 'paragraph',
  content: [{ type: 'text', text }],
});
const item = (text: string, ...lists: JSONContent[]): JSONContent => ({
  type: 'listItem',
  content: [para(text), ...lists],
});
const list = (...items: JSONContent[]): JSONContent => ({ type: 'bulletList', content: items });

let editor: Editor | null = null;
afterEach(() => editor?.destroy());

function open(content: JSONContent[]): Editor {
  editor = new Editor({
    extensions: EDITOR_EXTENSIONS,
    content: { type: 'doc', content },
    injectCSS: false,
  });
  return editor;
}

const depthOf = (current: Editor) => listDepth(current.getJSON().content ?? []);

function cursorIn(current: Editor, text: string): void {
  let at = -1;
  current.state.doc.descendants((node, pos) => {
    if (node.isText && node.text === text) at = pos + 1;
  });
  current.commands.setTextSelection(at);
}

describe('ListDepthLimit', () => {
  it('lets a list reach the depth the api allows', () => {
    const current = open([list(item('a'), item('b'))]);
    cursorIn(current, 'b');
    current.commands.sinkListItem('listItem');
    expect(depthOf(current)).toBe(2);
  });

  it('refuses Tab on an item whose own sub-list would end up a level too deep', () => {
    // b -> c -> d is already three deep; b moving under a would make d the fourth.
    const current = open([list(item('a'), item('b', list(item('c', list(item('d'))))))]);
    const before = JSON.stringify(current.getJSON());
    expect(depthOf(current)).toBe(ARTICLE_LIST_MAX_DEPTH);
    cursorIn(current, 'b');
    current.commands.sinkListItem('listItem');
    expect(JSON.stringify(current.getJSON())).toBe(before);
    expect(articleBodySchema.safeParse(current.getJSON()).success).toBe(true);
  });

  it('refuses a paste that brings in a list four deep', () => {
    const current = open([para('start')]);
    const before = JSON.stringify(current.getJSON());
    current.commands.insertContent(
      list(item('1', list(item('2', list(item('3', list(item('4')))))))),
    );
    expect(JSON.stringify(current.getJSON())).toBe(before);
  });

  it('takes a list three deep', () => {
    const current = open([para('start')]);
    current.commands.insertContent(list(item('1', list(item('2', list(item('3')))))));
    expect(depthOf(current)).toBe(3);
  });
});
