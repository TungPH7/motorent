import { Node, mergeAttributes } from '@tiptap/react';

/** The two looks of a callout; the same two the api accepts. */
export const CALLOUT_TONES = ['info', 'warning'] as const;
export type CalloutTone = (typeof CALLOUT_TONES)[number];

export const DEFAULT_CALLOUT_TONE: CalloutTone = 'info';

export const CALLOUT_NODE_NAME = 'callout';

export function isCalloutTone(value: unknown): value is CalloutTone {
  return CALLOUT_TONES.some((tone) => tone === value);
}

/**
 * A box that sets a note apart from the text: paragraphs, lists and images, with a tone. It has no
 * view of its own: the tone is switched from the toolbar while the cursor is inside.
 */
export const Callout = Node.create({
  name: CALLOUT_NODE_NAME,
  group: 'block',
  content: '(paragraph | bulletList | orderedList | image)+',
  defining: true,

  addAttributes() {
    return {
      tone: {
        default: DEFAULT_CALLOUT_TONE,
        parseHTML: (element) => {
          const tone = element.getAttribute('data-tone');
          return isCalloutTone(tone) ? tone : DEFAULT_CALLOUT_TONE;
        },
        renderHTML: (attributes) => ({ 'data-tone': String(attributes.tone) }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="callout"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-type': 'callout' }), 0];
  },
});
