import type { SiteLocale } from '@motorent/contracts/locales';
import { useState } from 'react';
import { articlesApi } from '../api/articles-api';

/**
 * "Xem thử": the window opens inside the click, while the browser still counts it as the user's
 * doing (a window opened after the request is blocked as a pop-up); it goes to the preview address
 * when that arrives. A blocked window leaves the address as a link to tap; a failed request closes
 * the empty window and hands the error to `onFailure`.
 */
export function usePreview(
  articleId: string | null,
  locale: SiteLocale,
  onFailure: (error: unknown) => void,
) {
  const [pending, setPending] = useState(false);
  const [link, setLink] = useState<{ locale: SiteLocale; url: string } | null>(null);

  const start = async () => {
    if (articleId === null) return;
    setLink(null);
    const opened = window.open('', '_blank');
    if (opened) opened.opener = null;
    setPending(true);
    try {
      const { url } = await articlesApi.preview(articleId, locale);
      if (opened) opened.location.href = url;
      else setLink({ locale, url });
    } catch (error) {
      opened?.close();
      onFailure(error);
    } finally {
      setPending(false);
    }
  };

  return { start, pending, link: link?.locale === locale ? link.url : null };
}
