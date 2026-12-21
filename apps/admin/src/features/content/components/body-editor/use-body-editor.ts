import { articleBodySchema, type ArticleBody } from '@motorent/contracts/article-body';
import { useState, type ChangeEvent } from 'react';

const pretty = (body: ArticleBody) => JSON.stringify(body, null, 2);

/**
 * The body as editable JSON text. The text goes up (`onChange`) only when it is a body the schema
 * accepts; while it is not, the text stays as typed and says so. A body replaced from outside
 * (a reload after a conflict) replaces the text.
 */
export function useBodyEditor(value: ArticleBody, onChange: (body: ArticleBody) => void) {
  const [text, setText] = useState(() => pretty(value));
  const [sent, setSent] = useState(() => JSON.stringify(value));
  const [valid, setValid] = useState(true);

  if (JSON.stringify(value) !== sent) {
    setSent(JSON.stringify(value));
    setText(pretty(value));
    setValid(true);
  }

  const change = (event: ChangeEvent<HTMLTextAreaElement>) => {
    const next = event.target.value;
    setText(next);
    let parsed: unknown;
    try {
      parsed = JSON.parse(next);
    } catch {
      setValid(false);
      return;
    }
    const body = articleBodySchema.safeParse(parsed);
    setValid(body.success);
    if (!body.success) return;
    setSent(JSON.stringify(body.data));
    onChange(body.data);
  };

  return { text, valid, change };
}
