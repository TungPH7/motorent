import {
  ARTICLE_IMAGE_ALT_MAX,
  ARTICLE_BODY_MAX_CHARS,
  ARTICLE_IMAGE_CAPTION_MAX,
  ARTICLE_MAP_LABEL_MAX,
  ARTICLE_VIDEO_TITLE_MAX,
  EMPTY_ARTICLE_BODY,
  articleBodySchema,
  type ArticleBody,
} from '@motorent/contracts/article-body';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { NodeSelection } from '@tiptap/pm/state';
import type { Editor } from '@tiptap/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { BODY_EMIT_DEBOUNCE_MS } from '~/config/app-config';
import { SHOP_VALUE_CHOICES } from '~/testing/article-fixtures';
import { apiUrl, ownerUser, photoFixture, signedInAs } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { BodyEditor } from './body-editor';

const PUBLIC_URL = 'http://127.0.0.1:9090/motorent-public/articles/a1/p1.jpg';

const WITH_TEXT: ArticleBody = {
  type: 'doc',
  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Xin chào' }] }],
};

const WITH_IMAGE = (photoId: string): ArticleBody => ({
  type: 'doc',
  content: [{ type: 'image', attrs: { photoId, alt: '', caption: '' } }, { type: 'paragraph' }],
});

const ARTICLE_PHOTO = photoFixture({
  id: 'p1',
  kind: 'ARTICLE_IMAGE',
  ownerType: 'ARTICLE',
  ownerId: 'a1',
});

/** The api as the editor needs it: the article's photos, their public address, the shop's numbers. */
function serveApi({
  photos = [ARTICLE_PHOTO],
}: { photos?: ReturnType<typeof photoFixture>[] } = {}) {
  mswServer.use(
    signedInAs(ownerUser),
    http.get(apiUrl('/photos'), () => HttpResponse.json({ data: photos })),
    http.post(apiUrl('/photos/:id/view'), () =>
      HttpResponse.json({ url: PUBLIC_URL, expiresAt: null }),
    ),
    http.get(apiUrl('/articles/shop-values'), () =>
      HttpResponse.json({ data: SHOP_VALUE_CHOICES }),
    ),
  );
}

interface HarnessProps {
  initial: ArticleBody;
  articleId: string | null;
  onChange: (body: ArticleBody) => void;
}

/** A form around the editor: the value goes up and comes back, and a button replaces it from outside. */
function Harness({ initial, articleId, onChange }: HarnessProps) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <BodyEditor
        value={value}
        onChange={(body) => {
          onChange(body);
          setValue(body);
        }}
        articleId={articleId}
        locale="vi"
      />
      <button type="button" onClick={() => setValue((current) => ({ ...current }))}>
        same body again
      </button>
      <button type="button" onClick={() => setValue(WITH_TEXT)}>
        replace from outside
      </button>
    </>
  );
}

function renderEditor({
  value = EMPTY_ARTICLE_BODY,
  articleId = 'a1',
}: { value?: ArticleBody; articleId?: string | null } = {}) {
  const onChange = vi.fn<(body: ArticleBody) => void>();
  renderWithProviders(<Harness initial={value} articleId={articleId} onChange={onChange} />);
  return { onChange, user: userEvent.setup() };
}

const bodyField = () => screen.findByRole('textbox', { name: translateVi('content.fields.body') });
const tool = (key: string) =>
  screen.getByRole('button', { name: translateVi(`content.editor.toolbar.${key}`) });
/** Waits out the pause after which typing would have been sent. */
const pastTheDebounce = () =>
  act(() => new Promise<void>((resolve) => setTimeout(resolve, BODY_EMIT_DEBOUNCE_MS * 2)));
/** Moves on from the editor, as a click on another button does: that sends what was typed. */
const leave = (user: ReturnType<typeof userEvent.setup>) => user.click(document.body);
const lastBody = (onChange: ReturnType<typeof vi.fn>) => onChange.mock.calls.at(-1)?.[0] as unknown;

/** Every node and mark type in the JSON, to check what the editor wrote. */
function typesIn(json: unknown): Set<string> {
  const found = new Set<string>();
  const walk = (node: unknown) => {
    if (Array.isArray(node)) node.forEach(walk);
    else if (typeof node === 'object' && node !== null) {
      const record = node as Record<string, unknown>;
      if (typeof record.type === 'string') found.add(record.type);
      Object.values(record).forEach(walk);
    }
  };
  walk(json);
  return found;
}

/** TipTap keeps its editor on the element it draws into. */
const editorOf = (field: HTMLElement) => (field as HTMLElement & { editor: Editor }).editor;

describe('BodyEditor', () => {
  it('shows the body it is given, and does not call onChange for it', async () => {
    serveApi();
    const { onChange } = renderEditor({ value: WITH_TEXT });
    expect(await screen.findByText('Xin chào')).toBeInTheDocument();
    await pastTheDebounce();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('does not call onChange on mount or when the body is replaced from outside', async () => {
    serveApi();
    const { onChange, user } = renderEditor();
    await bodyField();
    await user.click(screen.getByRole('button', { name: 'replace from outside' }));
    expect(await screen.findByText('Xin chào')).toBeInTheDocument();
    await leave(user);
    await pastTheDebounce();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('writes a body the api accepts', async () => {
    serveApi();
    const { onChange, user } = renderEditor();
    const field = await bodyField();
    await user.click(field);

    await user.click(tool('heading2'));
    await user.keyboard('Giá thuê{Enter}');
    await user.keyboard('Xe ');
    await user.click(tool('bold'));
    await user.keyboard('rất đẹp');
    await user.click(tool('bold'));
    await user.keyboard(' ');

    await user.click(tool('link'));
    const dialog = await screen.findByRole('dialog', {
      name: translateVi('content.editor.link.title'),
    });
    await user.type(
      within(dialog).getByLabelText(translateVi('content.editor.link.url')),
      'https://motorent.vn',
    );
    await user.click(
      within(dialog).getByRole('button', { name: translateVi('content.editor.link.insert') }),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    await user.keyboard('{Enter}');
    await user.click(tool('bulletList'));
    await user.keyboard('Một{Enter}Hai');

    await user.click(tool('callout'));
    await user.keyboard('Nhớ mang bằng lái');

    await user.click(tool('shopValue'));
    const picker = await screen.findByRole('dialog', {
      name: translateVi('content.editor.shopValue.title'),
    });
    await user.selectOptions(
      await within(picker).findByLabelText(translateVi('content.editor.shopValue.kind')),
      translateVi('content.editor.shopValue.keys.MODEL_DAY'),
    );
    await user.selectOptions(
      within(picker).getByLabelText(translateVi('content.editor.shopValue.model')),
      'Honda Lead',
    );
    await user.click(
      within(picker).getByRole('button', { name: translateVi('content.editor.shopValue.insert') }),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    await leave(user);
    const written = lastBody(onChange);
    const parsed = articleBodySchema.safeParse(written);
    expect(parsed.success).toBe(true);
    expect(typesIn(written)).toEqual(
      new Set([
        'doc',
        'heading',
        'paragraph',
        'text',
        'bold',
        'link',
        'bulletList',
        'listItem',
        'callout',
        'shopValue',
      ]),
    );
    expect(articleBodySchema.parse(written).content[0]).toMatchObject({
      type: 'heading',
      attrs: { level: 2 },
    });
    // The chip shows the number as the shop has it now.
    expect(
      screen.getByText(
        `${translateVi('content.editor.shopValue.keys.MODEL_DAY')} · Honda Lead: 150.000 đ`,
      ),
    ).toBeInTheDocument();
  });

  describe('sending what was typed', () => {
    it('sends a burst of typing once, after a pause', async () => {
      serveApi();
      const { onChange, user } = renderEditor();
      await user.click(await bodyField());
      await user.keyboard('Xin chào');
      expect(onChange).not.toHaveBeenCalled();
      await waitFor(() => expect(onChange).toHaveBeenCalledTimes(1));
      await pastTheDebounce();
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(articleBodySchema.parse(lastBody(onChange))).toEqual(WITH_TEXT);
    });

    it('sends at once when the editor loses focus', async () => {
      serveApi();
      const { onChange, user } = renderEditor();
      await user.click(await bodyField());
      await user.keyboard('Xin chào');
      await leave(user);
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(articleBodySchema.parse(lastBody(onChange))).toEqual(WITH_TEXT);
    });

    it('sends what was typed last when the editor closes', async () => {
      serveApi();
      const onChange = vi.fn<(body: ArticleBody) => void>();
      const view = renderWithProviders(
        <Harness initial={EMPTY_ARTICLE_BODY} articleId="a1" onChange={onChange} />,
      );
      const user = userEvent.setup();
      await user.click(await bodyField());
      await user.keyboard('Xin chào');
      view.unmount();
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(articleBodySchema.parse(lastBody(onChange))).toEqual(WITH_TEXT);
    });

    it('drops typing that was waiting when the form replaces the body', async () => {
      serveApi();
      const { onChange, user } = renderEditor();
      await user.click(await bodyField());
      await user.keyboard('Xin');
      // A click of the mouse would blur the editor first; this change comes while it has the focus.
      fireEvent.click(screen.getByRole('button', { name: 'replace from outside' }));
      expect(await screen.findByText('Xin chào')).toBeInTheDocument();
      await pastTheDebounce();
      expect(onChange).not.toHaveBeenCalled();
    });
  });

  it('marks the toolbar buttons that are on', async () => {
    serveApi();
    const { user } = renderEditor();
    await user.click(await bodyField());
    expect(tool('bold')).toHaveAttribute('aria-pressed', 'false');
    await user.click(tool('bold'));
    expect(tool('bold')).toHaveAttribute('aria-pressed', 'true');
    await user.click(tool('heading3'));
    expect(tool('heading3')).toHaveAttribute('aria-pressed', 'true');
    expect(tool('paragraph')).toHaveAttribute('aria-pressed', 'false');
  });

  describe('links', () => {
    it('refuses a javascript: link', async () => {
      serveApi();
      const { onChange, user } = renderEditor();
      await user.click(await bodyField());
      await user.click(tool('link'));
      const dialog = await screen.findByRole('dialog');
      await user.type(
        within(dialog).getByLabelText(translateVi('content.editor.link.url')),
        'javascript:alert(1)',
      );
      await user.click(
        within(dialog).getByRole('button', { name: translateVi('content.editor.link.insert') }),
      );

      expect(
        await within(dialog).findByText(translateVi('validation.articleLink')),
      ).toBeInTheDocument();
      expect(within(dialog).getByLabelText(translateVi('content.editor.link.url'))).toBeInvalid();
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      await pastTheDebounce();
      expect(typesIn(onChange.mock.calls.map((call) => call[0]))).not.toContain('link');
    });

    it('does not submit the page form when Enter is pressed in the link box', async () => {
      serveApi();
      const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
      const onChange = vi.fn();
      renderWithProviders(
        <form onSubmit={onSubmit}>
          <Harness initial={EMPTY_ARTICLE_BODY} articleId="a1" onChange={onChange} />
          <button type="submit">save</button>
        </form>,
      );
      const user = userEvent.setup();
      await user.click(await bodyField());
      await user.click(tool('link'));
      await user.type(
        await screen.findByLabelText(translateVi('content.editor.link.url')),
        '/guides/cho-thue{Enter}',
      );
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(onSubmit).not.toHaveBeenCalled();
      await leave(user);
      expect(typesIn(lastBody(onChange))).toContain('link');
    });
  });

  describe('images', () => {
    it('turns off images until the article is saved', async () => {
      serveApi();
      const { user } = renderEditor({ articleId: null });
      await bodyField();
      expect(tool('image')).toBeDisabled();
      expect(tool('image')).toHaveAccessibleDescription(
        translateVi('content.editor.toolbar.imageNeedsSave'),
      );
      expect(
        screen.getByText(translateVi('content.editor.toolbar.imageNeedsSave')),
      ).toBeInTheDocument();
      await user.click(tool('image'));
      expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('adds an article photo and asks for its alt', async () => {
      serveApi();
      const { onChange, user } = renderEditor();
      await user.click(await bodyField());
      await user.click(tool('image'));
      const dialog = await screen.findByRole('dialog', {
        name: translateVi('content.editor.photos.title'),
      });
      await user.click(
        await within(dialog).findByRole('button', {
          name: translateVi('content.editor.photos.pick', { n: 1 }),
        }),
      );
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

      const alt = await screen.findByLabelText(translateVi('content.editor.image.alt'));
      await waitFor(() => expect(alt).toHaveFocus());
      expect(alt).toHaveAttribute('maxlength', String(ARTICLE_IMAGE_ALT_MAX));
      expect(screen.getByLabelText(translateVi('content.editor.image.caption'))).toHaveAttribute(
        'maxlength',
        String(ARTICLE_IMAGE_CAPTION_MAX),
      );
      expect(await screen.findByRole('img')).toHaveAttribute('src', PUBLIC_URL);
      // The draft keeps an image without its alt; publishing asks for it.
      await waitFor(() =>
        expect(articleBodySchema.parse(lastBody(onChange)).content).toContainEqual({
          type: 'image',
          attrs: { photoId: 'p1', alt: '', caption: '' },
        }),
      );

      await user.keyboard('Xe Lead màu đỏ');
      await user.click(screen.getByLabelText(translateVi('content.editor.image.caption')));
      await user.keyboard('Ở bến xe');
      await waitFor(() =>
        expect(articleBodySchema.parse(lastBody(onChange)).content).toContainEqual({
          type: 'image',
          attrs: { photoId: 'p1', alt: 'Xe Lead màu đỏ', caption: 'Ở bến xe' },
        }),
      );
    });

    it('takes an image out of the text', async () => {
      serveApi();
      const { onChange, user } = renderEditor({ value: WITH_IMAGE('p1') });
      await user.click(
        await screen.findByRole('button', { name: translateVi('content.editor.image.remove') }),
      );
      await leave(user);
      expect(typesIn(lastBody(onChange))).not.toContain('image');
    });

    it('shows a placeholder for a photo the article no longer has', async () => {
      serveApi();
      renderEditor({ value: WITH_IMAGE('gone-photo') });
      expect(await screen.findByText(translateVi('content.editor.image.gone'))).toBeInTheDocument();
      expect(screen.queryByRole('img')).toBeNull();
      expect(screen.getByLabelText(translateVi('content.editor.image.alt'))).toBeInTheDocument();
    });

    it('does not submit the page form when Enter is pressed in the alt box', async () => {
      serveApi();
      const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
      renderWithProviders(
        <form onSubmit={onSubmit}>
          <Harness initial={WITH_IMAGE('p1')} articleId="a1" onChange={vi.fn()} />
          <button type="submit">save</button>
        </form>,
      );
      const user = userEvent.setup();
      await user.type(
        await screen.findByLabelText(translateVi('content.editor.image.alt')),
        'x{Enter}',
      );
      expect(onSubmit).not.toHaveBeenCalled();
    });
  });

  describe('text that is not a body the api accepts', () => {
    const pasteTooMuch = (field: HTMLElement) =>
      fireEvent.paste(field, {
        clipboardData: {
          types: ['text/plain'],
          getData: (type: string) =>
            type === 'text/plain' ? 'x'.repeat(ARTICLE_BODY_MAX_CHARS) : '',
        },
      });

    it('is not sent, and the reason stays when the form hands the same body back', async () => {
      serveApi();
      const { onChange, user } = renderEditor();
      const field = await bodyField();
      await user.click(field);
      pasteTooMuch(field);
      await leave(user);
      const reason = translateVi('validation.articleBodyTooLong');
      expect(await screen.findByText(reason)).toBeInTheDocument();
      expect(onChange).not.toHaveBeenCalled();

      // The form saved the old body and gives it back as a new object: the typing is still there.
      await user.click(screen.getByRole('button', { name: 'same body again' }));
      await pastTheDebounce();
      expect(screen.getByText(reason)).toBeInTheDocument();
      expect(onChange).not.toHaveBeenCalled();
    });

    it('goes away when a body from outside replaces the text', async () => {
      serveApi();
      const { user } = renderEditor();
      const field = await bodyField();
      await user.click(field);
      pasteTooMuch(field);
      await leave(user);
      const reason = translateVi('validation.articleBodyTooLong');
      await screen.findByText(reason);
      await user.click(screen.getByRole('button', { name: 'replace from outside' }));
      await waitFor(() => expect(screen.queryByText(reason)).toBeNull());
    });
  });

  describe('lists', () => {
    it('nests items three deep and no deeper, so the body stays one the api accepts', async () => {
      serveApi();
      const { onChange, user } = renderEditor();
      await user.click(await bodyField());
      await user.click(tool('bulletList'));
      await user.keyboard('Một{Enter}');
      await user.keyboard('{Tab}Hai{Enter}');
      await user.keyboard('{Tab}Ba{Enter}');
      // A fourth level is refused: the item stays where it is.
      await user.keyboard('{Tab}Bốn');
      await leave(user);

      const body = articleBodySchema.parse(lastBody(onChange));
      const depthOf = (node: unknown): number => {
        if (typeof node !== 'object' || node === null) return 0;
        const record = node as { type?: string; content?: unknown[] };
        const own = record.type === 'bulletList' ? 1 : 0;
        return own + Math.max(0, ...(record.content ?? []).map(depthOf));
      };
      expect(depthOf(body)).toBe(3);
      expect(screen.queryByText(translateVi('content.fields.bodyInvalid'))).toBeNull();
    });

    it('keeps the body valid when a heading is asked for inside a list item', async () => {
      serveApi();
      const { onChange, user } = renderEditor();
      await user.click(await bodyField());
      await user.click(tool('bulletList'));
      await user.keyboard('Một');
      await user.click(tool('heading2'));
      await leave(user);
      expect(articleBodySchema.safeParse(lastBody(onChange)).success).toBe(true);
      expect(screen.queryByText(translateVi('content.fields.bodyInvalid'))).toBeNull();
    });
  });

  describe('callouts', () => {
    it('takes the callout apart and keeps what was in it', async () => {
      serveApi();
      const { onChange, user } = renderEditor();
      await user.click(await bodyField());
      await user.click(tool('callout'));
      await user.keyboard('Chú ý');
      await user.click(tool('callout'));
      await leave(user);
      expect(articleBodySchema.parse(lastBody(onChange)).content).toMatchObject([
        { type: 'paragraph', content: [{ type: 'text', text: 'Chú ý' }] },
      ]);
    });

    it('switches the tone of the callout the cursor is in', async () => {
      serveApi();
      const { onChange, user } = renderEditor();
      await user.click(await bodyField());
      expect(
        screen.queryByRole('group', { name: translateVi('content.editor.toolbar.toneLabel') }),
      ).toBeNull();
      await user.click(tool('callout'));
      await user.keyboard('Chú ý');
      const tones = await screen.findByRole('group', {
        name: translateVi('content.editor.toolbar.toneLabel'),
      });
      const warning = within(tones).getByRole('button', {
        name: translateVi('content.editor.toolbar.tone.warning'),
      });
      expect(
        within(tones).getByRole('button', {
          name: translateVi('content.editor.toolbar.tone.info'),
        }),
      ).toHaveAttribute('aria-pressed', 'true');
      await user.click(warning);
      expect(warning).toHaveAttribute('aria-pressed', 'true');
      await waitFor(() =>
        expect(articleBodySchema.parse(lastBody(onChange)).content).toMatchObject([
          { type: 'callout', attrs: { tone: 'warning' } },
        ]),
      );
    });
  });

  describe('videos and chat buttons', () => {
    const videoBlocks = (onChange: ReturnType<typeof vi.fn>) =>
      articleBodySchema.parse(lastBody(onChange)).content.filter((block) => block.type === 'video');

    it('inserts a video from a YouTube link', async () => {
      serveApi();
      const { onChange, user } = renderEditor();
      await user.click(await bodyField());
      await user.click(tool('video'));
      const dialog = await screen.findByRole('dialog');
      await user.type(
        within(dialog).getByLabelText(translateVi('content.editor.video.link')),
        'https://youtu.be/dQw4w9WgXcQ',
      );
      await user.type(
        within(dialog).getByLabelText(translateVi('content.editor.video.title')),
        'Đường đèo Hải Vân',
      );
      await user.click(
        within(dialog).getByRole('button', { name: translateVi('content.editor.video.insert') }),
      );
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      await leave(user);
      expect(videoBlocks(onChange)).toEqual([
        {
          type: 'video',
          attrs: { provider: 'youtube', videoId: 'dQw4w9WgXcQ', title: 'Đường đèo Hải Vân' },
        },
      ]);
    });

    it('refuses a link without a video', async () => {
      serveApi();
      const { onChange, user } = renderEditor();
      await user.click(await bodyField());
      await user.click(tool('video'));
      const dialog = await screen.findByRole('dialog');
      await user.type(
        within(dialog).getByLabelText(translateVi('content.editor.video.link')),
        'https://www.youtube.com/playlist?list=PL123',
      );
      await user.click(
        within(dialog).getByRole('button', { name: translateVi('content.editor.video.insert') }),
      );
      expect(
        await within(dialog).findByText(translateVi('content.editor.video.badLink')),
      ).toBeInTheDocument();
      await leave(user);
      expect(onChange.mock.calls.length === 0 || videoBlocks(onChange).length === 0).toBe(true);
    });

    it('inserts chat buttons', async () => {
      serveApi();
      const { onChange, user } = renderEditor();
      await user.click(await bodyField());
      await user.click(tool('chatButtons'));
      expect(
        await screen.findByText(translateVi('content.editor.chatButtons.summary')),
      ).toBeInTheDocument();
      await leave(user);
      expect(articleBodySchema.parse(lastBody(onChange)).content).toContainEqual({
        type: 'chatButtons',
      });
    });

    it('edits the title of a video in place', async () => {
      serveApi();
      const body: ArticleBody = {
        type: 'doc',
        content: [
          { type: 'video', attrs: { provider: 'youtube', videoId: 'dQw4w9WgXcQ', title: '' } },
          { type: 'paragraph' },
        ],
      };
      const { onChange, user } = renderEditor({ value: body });
      const title = await screen.findByLabelText(translateVi('content.editor.video.title'));
      expect(title).toHaveAttribute('maxlength', String(ARTICLE_VIDEO_TITLE_MAX));
      expect(
        screen.getByRole('link', { name: translateVi('content.editor.video.open') }),
      ).toHaveAttribute('href', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');
      await user.type(title, 'Cầu Rồng{Enter}');
      await leave(user);
      expect(videoBlocks(onChange)).toMatchObject([{ attrs: { title: 'Cầu Rồng' } }]);
    });
  });

  describe('inserting at a selected block', () => {
    it('puts a map after a selected video instead of replacing it', async () => {
      serveApi();
      const video: ArticleBody = {
        type: 'doc',
        content: [
          {
            type: 'video',
            attrs: { provider: 'youtube', videoId: 'dQw4w9WgXcQ', title: 'Cầu Rồng' },
          },
          { type: 'paragraph' },
        ],
      };
      const { onChange, user } = renderEditor({ value: video });
      const editor = editorOf(await bodyField());
      act(() => {
        editor.commands.setNodeSelection(0);
      });
      expect(editor.state.selection).toBeInstanceOf(NodeSelection);
      await user.click(tool('map'));
      const dialog = await screen.findByRole('dialog');
      await user.type(
        within(dialog).getByLabelText(translateVi('content.editor.map.point')),
        '16.0544, 108.2022',
      );
      await user.type(
        within(dialog).getByLabelText(translateVi('content.editor.map.label')),
        'Cầu Rồng',
      );
      await user.click(
        within(dialog).getByRole('button', { name: translateVi('content.editor.map.insert') }),
      );
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      await leave(user);
      const types = articleBodySchema.parse(lastBody(onChange)).content.map((block) => block.type);
      expect(types.slice(0, 2)).toEqual(['video', 'map']);
    });

    it('still replaces selected text with a shop value', async () => {
      serveApi();
      const { onChange, user } = renderEditor({ value: WITH_TEXT });
      const editor = editorOf(await bodyField());
      act(() => {
        editor.commands.selectAll();
      });
      await user.click(tool('shopValue'));
      const picker = await screen.findByRole('dialog', {
        name: translateVi('content.editor.shopValue.title'),
      });
      await user.selectOptions(
        await within(picker).findByLabelText(translateVi('content.editor.shopValue.kind')),
        translateVi('content.editor.shopValue.keys.MODEL_DAY'),
      );
      await user.selectOptions(
        within(picker).getByLabelText(translateVi('content.editor.shopValue.model')),
        'Honda Lead',
      );
      await user.click(
        within(picker).getByRole('button', {
          name: translateVi('content.editor.shopValue.insert'),
        }),
      );
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      await leave(user);
      expect(JSON.stringify(lastBody(onChange))).not.toContain('Xin chào');
      expect(typesIn(lastBody(onChange)).has('shopValue')).toBe(true);
    });
  });

  describe('maps', () => {
    const mapBlocks = (onChange: ReturnType<typeof vi.fn>) =>
      articleBodySchema.parse(lastBody(onChange)).content.filter((block) => block.type === 'map');

    it('inserts a map from pasted coordinates', async () => {
      serveApi();
      const { onChange, user } = renderEditor();
      await user.click(await bodyField());
      await user.click(tool('map'));
      const dialog = await screen.findByRole('dialog');
      await user.type(
        within(dialog).getByLabelText(translateVi('content.editor.map.point')),
        '16.0544, 108.2022',
      );
      await user.type(
        within(dialog).getByLabelText(translateVi('content.editor.map.label')),
        'Cầu Rồng',
      );
      await user.click(
        within(dialog).getByRole('radio', { name: translateVi('content.editor.map.zooms.STREET') }),
      );
      await user.click(
        within(dialog).getByRole('button', { name: translateVi('content.editor.map.insert') }),
      );
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      await leave(user);
      expect(mapBlocks(onChange)).toEqual([
        { type: 'map', attrs: { lat: 16.0544, lng: 108.2022, zoom: 16, label: 'Cầu Rồng' } },
      ]);
      expect(
        screen.getByRole('link', { name: translateVi('content.editor.map.open') }),
      ).toHaveAttribute('href', 'https://www.google.com/maps/search/?api=1&query=16.0544,108.2022');
      expect(
        screen.getByText(`16.05440, 108.20220 · ${translateVi('content.editor.map.zooms.STREET')}`),
      ).toBeInTheDocument();
    });

    it('preselects the area zoom', async () => {
      serveApi();
      const { onChange, user } = renderEditor();
      await user.click(await bodyField());
      await user.click(tool('map'));
      const dialog = await screen.findByRole('dialog');
      await user.type(
        within(dialog).getByLabelText(translateVi('content.editor.map.point')),
        '16.0544 108.2022',
      );
      await user.click(
        within(dialog).getByRole('button', { name: translateVi('content.editor.map.insert') }),
      );
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      await leave(user);
      expect(mapBlocks(onChange)).toMatchObject([{ attrs: { zoom: 14, label: '' } }]);
    });

    it('refuses a short Google Maps link', async () => {
      serveApi();
      const { onChange, user } = renderEditor();
      await user.click(await bodyField());
      await user.click(tool('map'));
      const dialog = await screen.findByRole('dialog');
      await user.type(
        within(dialog).getByLabelText(translateVi('content.editor.map.point')),
        'https://maps.app.goo.gl/abc123',
      );
      await user.click(
        within(dialog).getByRole('button', { name: translateVi('content.editor.map.insert') }),
      );
      expect(
        await within(dialog).findByText(translateVi('content.editor.map.badPoint')),
      ).toBeInTheDocument();
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      await leave(user);
      expect(
        onChange.mock.calls.flatMap(([body]) =>
          articleBodySchema.parse(body).content.filter((block) => block.type === 'map'),
        ),
      ).toEqual([]);
    });

    it('edits the label of a map in place and keeps an odd zoom', async () => {
      serveApi();
      const body: ArticleBody = {
        type: 'doc',
        content: [
          { type: 'map', attrs: { lat: 16.0544, lng: 108.2022, zoom: 9, label: '' } },
          { type: 'paragraph' },
        ],
      };
      const { onChange, user } = renderEditor({ value: body });
      const label = await screen.findByLabelText(translateVi('content.editor.map.label'));
      expect(label).toHaveAttribute('maxlength', String(ARTICLE_MAP_LABEL_MAX));
      expect(screen.getByText('16.05440, 108.20220 · 9')).toBeInTheDocument();
      await user.type(label, 'Hội An{Enter}');
      await leave(user);
      expect(mapBlocks(onChange)).toMatchObject([{ attrs: { label: 'Hội An', zoom: 9 } }]);
    });
  });
});
