import { linkHrefSchema } from '@motorent/contracts/article-body';
import { useState, type KeyboardEvent } from 'react';

/** The address typed for a link, checked with the rule the api applies. */
export function useLinkDialog(initialHref: string, onApply: (href: string) => void) {
  const [href, setHref] = useState(initialHref);
  const [error, setError] = useState<string | null>(null);

  const apply = () => {
    const parsed = linkHrefSchema.safeParse(href.trim());
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? null);
      return;
    }
    onApply(parsed.data);
  };

  return {
    href,
    error,
    change: (value: string) => {
      setHref(value);
      setError(null);
    },
    apply,
    /** Enter applies the link; it must not save the article's draft (the form around the editor). */
    onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      apply();
    },
  };
}
