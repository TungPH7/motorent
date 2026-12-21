import {
  ARTICLE_LIST_MAX_DEPTH,
  listDepth,
  type ListDepthNode,
} from '@motorent/contracts/article-body';
import { Plugin, PluginKey, type Transaction } from '@tiptap/pm/state';
import { ReplaceAroundStep, ReplaceStep, type Step } from '@tiptap/pm/transform';
import { Extension } from '@tiptap/react';

const LIST_NAMES: readonly string[] = ['bulletList', 'orderedList'];

function depthOf(doc: Transaction['doc']): number {
  const json = doc.toJSON() as { content?: ListDepthNode[] };
  return listDepth(json.content ?? []);
}

function sliceHasList(step: ReplaceStep | ReplaceAroundStep): boolean {
  let found = false;
  step.slice.content.descendants((node) => {
    if (LIST_NAMES.includes(node.type.name)) found = true;
    return !found;
  });
  return found;
}

/**
 * Typing one character cannot nest a list, so the document is only measured after a step that
 * could: one that brings a list in, moves blocks around (Tab), or removes more than a character.
 */
function mayNestLists(step: Step): boolean {
  if (step instanceof ReplaceAroundStep) return true;
  if (step instanceof ReplaceStep) return sliceHasList(step) || step.to - step.from > 1;
  return false;
}

/**
 * Lists go three levels deep, as the api allows. The check is on the result, so Tab on an item
 * that carries its own sub-list, a paste and a drop are all held to it: a change that would make
 * the text deeper than that (and was not already) is dropped.
 */
export const ListDepthLimit = Extension.create({
  name: 'listDepthLimit',
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey('listDepthLimit'),
        filterTransaction: (tr) => {
          if (!tr.docChanged || !tr.steps.some(mayNestLists)) return true;
          const after = depthOf(tr.doc);
          return after <= ARTICLE_LIST_MAX_DEPTH || after <= depthOf(tr.before);
        },
      }),
    ];
  },
});
