/**
 * jsdom does no layout, and ProseMirror (the rich-text editor) asks the page where text is when it
 * scrolls the cursor into view or places it. These answer "nowhere": an empty list of boxes, a box
 * of no size, no element at a point. Only what the editor's tests reach is stubbed.
 */
const NO_BOX = {
  x: 0,
  y: 0,
  width: 0,
  height: 0,
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
  toJSON: () => ({}),
} satisfies DOMRect;

function emptyRectList(): DOMRectList {
  return Object.assign([], { item: () => null });
}

export function installLayoutStubs(): void {
  if (typeof Range.prototype.getClientRects !== 'function') {
    Range.prototype.getClientRects = emptyRectList;
  }
  if (typeof Range.prototype.getBoundingClientRect !== 'function') {
    Range.prototype.getBoundingClientRect = () => NO_BOX;
  }
  if (typeof Element.prototype.getClientRects !== 'function') {
    Element.prototype.getClientRects = emptyRectList;
  }
  if (typeof document.elementFromPoint !== 'function') {
    document.elementFromPoint = () => null;
  }
}
