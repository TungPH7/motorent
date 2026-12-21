import type { Photo } from '@motorent/contracts/photos';
import { useContext, useEffect, type KeyboardEvent, type RefObject } from 'react';
import { useArticlePhotos } from '../../model/use-article-photos';
import { AltFocusContext, ArticleIdContext } from './body-editor-context';
import { useSyncedText } from './use-synced-text';

export type ImagePhotoState =
  { kind: 'ready'; photo: Photo } | { kind: 'loading' } | { kind: 'failed' } | { kind: 'gone' };

export interface ImageViewArgs {
  /** The alt box, for the focus an image just added asks for. */
  altRef: RefObject<HTMLInputElement | null>;
  photoId: string;
  alt: string;
  caption: string;
  update: (attributes: { alt?: string; caption?: string }) => void;
}

/** What an image block shows: its photo (or why not), and its alt and caption boxes. */
export function useImageView({ altRef, photoId, alt, caption, update }: ImageViewArgs) {
  const articleId = useContext(ArticleIdContext);
  const altFocus = useContext(AltFocusContext);
  const photos = useArticlePhotos(articleId);

  // An image just added from the photo list asks for its alt first. The photo dialog is still
  // closing and gives the focus back to the text; the box takes it a frame later.
  useEffect(() => {
    if (altFocus.take()) requestAnimationFrame(() => altRef.current?.focus());
  }, [altFocus, altRef]);

  const photo = photos.data?.data.find((item) => item.id === photoId);
  let state: ImagePhotoState = { kind: 'loading' };
  if (photo !== undefined && !photo.hidden) state = { kind: 'ready', photo };
  else if (articleId === null || photo?.hidden === true || photos.isSuccess)
    state = { kind: 'gone' };
  else if (photos.isError) state = { kind: 'failed' };

  return {
    photo: state,
    alt: useSyncedText(alt, (text) => update({ alt: text })),
    caption: useSyncedText(caption, (text) => update({ caption: text })),
    /** Enter in these boxes must not save the draft: the editor sits inside the article's form. */
    keepFormFromSubmitting: (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'Enter') event.preventDefault();
    },
  };
}
