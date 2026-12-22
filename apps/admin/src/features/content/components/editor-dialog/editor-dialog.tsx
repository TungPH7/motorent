import { createPortal } from 'react-dom';
import { Dialog, type DialogProps } from '~/components/ui/dialog/dialog';

/**
 * A dialog of the editor, drawn on the page body instead of inside the editor: the editor sits in
 * the article's form, and a field of a dialog inside it would save the draft when Enter is pressed.
 */
export function EditorDialog(props: DialogProps) {
  return createPortal(<Dialog {...props} />, document.body);
}
