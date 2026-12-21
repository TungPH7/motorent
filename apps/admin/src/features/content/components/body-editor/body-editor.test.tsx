import { EMPTY_ARTICLE_BODY, type ArticleBody } from '@motorent/contracts/article-body';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { IntlProvider } from '~/i18n/intl-provider';
import { translateVi } from '~/testing/translate-vi';
import { BodyEditor } from './body-editor';

const WITH_TEXT: ArticleBody = {
  type: 'doc',
  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Xin chào' }] }],
};

function renderEditor(value: ArticleBody, onChange = vi.fn()) {
  const view = (next: ArticleBody) => (
    <IntlProvider>
      <BodyEditor value={next} onChange={onChange} articleId="a1" locale="vi" />
    </IntlProvider>
  );
  const result = render(view(value));
  return { onChange, rerender: (next: ArticleBody) => result.rerender(view(next)) };
}

const box = () => screen.getByLabelText(translateVi('content.fields.body'));

describe('BodyEditor (placeholder)', () => {
  it('passes a valid body up and ignores one the schema refuses', () => {
    const { onChange } = renderEditor(EMPTY_ARTICLE_BODY);
    fireEvent.change(box(), { target: { value: JSON.stringify(WITH_TEXT) } });
    expect(onChange).toHaveBeenCalledWith(WITH_TEXT);

    onChange.mockClear();
    fireEvent.change(box(), { target: { value: '{"type":"doc","content":[{"type":"nope"}]}' } });
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText(translateVi('content.fields.bodyInvalid'))).toBeInTheDocument();
  });

  it('shows the new text when the body is replaced from outside', () => {
    const { rerender } = renderEditor(EMPTY_ARTICLE_BODY);
    rerender(WITH_TEXT);
    expect(JSON.parse((box() as HTMLTextAreaElement).value)).toEqual(WITH_TEXT);
  });
});
