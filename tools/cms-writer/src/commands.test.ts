import type { Article } from '@motorent/contracts/articles';
import { BACK_TRANSLATION_MAX } from '@motorent/contracts/articles';
import { describe, expect, it } from 'vitest';
import { createApiClient } from './api-client.js';
import {
  ARTICLE_CHANGED_MESSAGE,
  CommandError,
  createGuide,
  list,
  save,
  show,
  values,
  whoami,
  type CommandResult,
} from './commands.js';
import {
  jsonResponse,
  problemResponse,
  recordingFetch,
  type FakeFetch,
} from './testing/fake-fetch.js';

const NOW = '2026-12-24T01:00:00.000Z';
const PERSON = { id: 'u1', displayName: 'Writer' };
const DRAFT_FILE =
  '---\ntitle: Rent a bike\nslug: rent-a-bike\ndescription: How it works\n---\nHello **you**\n';

function translation(locale: string, revision: number) {
  return {
    locale,
    title: 'Thuê xe',
    slug: 'thue-xe',
    description: 'Mô tả',
    body: {
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Xin chào' }] }],
    },
    revision,
    backTranslation: null,
    backTranslationRevision: null,
    status: 'DRAFT',
    stale: false,
    live: null,
    updatedAt: NOW,
    updatedBy: PERSON,
  };
}

function article(overrides: Partial<Record<string, unknown>> = {}): Article {
  return {
    id: 'a1',
    target: { kind: 'GUIDE' },
    modelName: null,
    guide: { topic: null, authorName: '' },
    viRevision: 4,
    translations: [translation('vi', 4), translation('ko', 7)],
    createdAt: NOW,
    ...overrides,
  } as Article;
}

function setup(...responses: Response[]): {
  fake: FakeFetch;
  run: <T>(fn: (client: ReturnType<typeof createApiClient>) => Promise<T>) => Promise<T>;
} {
  const fake = recordingFetch(responses);
  const client = createApiClient({
    baseUrl: 'https://api.test',
    token: 'mrw_x',
    fetch: fake.fetch,
  });
  return { fake, run: (fn) => fn(client) };
}

function output(result: CommandResult): string {
  return result.out;
}

describe('save', () => {
  it('sends the revision it just read as baseRevision, and the article viRevision', async () => {
    const { fake, run } = setup(jsonResponse(article()), jsonResponse(article()));
    const result = await run((client) =>
      save(client, { id: 'a1', locale: 'ko', file: DRAFT_FILE }),
    );
    expect(fake.requests.map((request) => request.method)).toEqual(['GET', 'PUT']);
    const put = fake.requests[1];
    expect(put?.url).toBe('https://api.test/api/v1/articles/a1/translations/ko');
    expect(put?.headers['x-csrf-guard']).toBe('1');
    const sent = JSON.parse(put?.body ?? '{}') as Record<string, unknown>;
    expect(sent).toMatchObject({
      baseRevision: 7,
      seenViRevision: 4,
      title: 'Rent a bike',
      slug: 'rent-a-bike',
      description: 'How it works',
    });
    expect(sent['backTranslation']).toBeUndefined();
    expect(output(result)).toContain('a1');
  });

  it('sends no seenViRevision for the Vietnamese tab, and a null base for a new tab', async () => {
    const { fake, run } = setup(
      jsonResponse(article({ translations: [] })),
      jsonResponse(article()),
    );
    await run((client) => save(client, { id: 'a1', locale: 'vi', file: DRAFT_FILE }));
    const sent = JSON.parse(fake.requests[1]?.body ?? '{}') as Record<string, unknown>;
    expect(sent['baseRevision']).toBeNull();
    expect('seenViRevision' in sent).toBe(false);
  });

  it('sends the back translation text for a language that keeps one', async () => {
    const { fake, run } = setup(jsonResponse(article()), jsonResponse(article()));
    await run((client) =>
      save(client, { id: 'a1', locale: 'ko', file: DRAFT_FILE, backFile: 'Xin chào bạn\n' }),
    );
    const sent = JSON.parse(fake.requests[1]?.body ?? '{}') as Record<string, unknown>;
    expect(sent['backTranslation']).toBe('Xin chào bạn\n');
  });

  it('says the article changed on a 409, and does not try again', async () => {
    const { fake, run } = setup(jsonResponse(article()), problemResponse(409, 'ARTICLE_CHANGED'));
    const error = await run((client) =>
      save(client, { id: 'a1', locale: 'ko', file: DRAFT_FILE }),
    ).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(CommandError);
    expect(error).toMatchObject({
      message: 'Bài đã bị sửa từ lúc bạn đọc; chạy `show` lấy bản mới rồi sửa lại',
      exitCode: 1,
    });
    expect(fake.requests.map((request) => request.method)).toEqual(['GET', 'PUT']);
  });

  it('sends nothing when the Markdown is wrong, and names the line in the whole file', async () => {
    const { fake, run } = setup();
    const bad = '---\ntitle: a\nslug:\ndescription:\n---\nfine\n\n| a | b |\n';
    const error = await run((client) => save(client, { id: 'a1', locale: 'vi', file: bad })).catch(
      (caught: unknown) => caught,
    );
    expect(error).toBeInstanceOf(CommandError);
    expect((error as CommandError).message).toContain('line 8');
    expect(fake.requests).toHaveLength(0);
  });

  it('sends nothing when the front matter is wrong', async () => {
    const { fake, run } = setup();
    const error = await run((client) =>
      save(client, { id: 'a1', locale: 'vi', file: 'no front matter' }),
    ).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(CommandError);
    expect(fake.requests).toHaveLength(0);
  });

  it.each([
    ['colour: red', 'viRevision'],
    ['title', 'viRevision'],
    ['revision: x', 'whole number, or new'],
    ['viRevision: -1', 'viRevision must be a whole number'],
  ])('explains front matter line %j', async (line, expected) => {
    const { fake, run } = setup();
    const file = `---\ntitle: a\nslug:\ndescription:\n${line}\n---\nHello\n`;
    const error = await run((client) => save(client, { id: 'a1', locale: 'ko', file })).catch(
      (caught: unknown) => caught,
    );
    expect(error).toBeInstanceOf(CommandError);
    const message = (error as CommandError).message;
    expect(message).toContain('line 5');
    expect(message).toContain(expected);
    expect(message).not.toContain('JSON');
    expect(fake.requests).toHaveLength(0);
  });

  it.each(['vi', 'en'])('refuses a back translation for %s before any request', async (locale) => {
    const { fake, run } = setup();
    const error = await run((client) =>
      save(client, { id: 'a1', locale, file: DRAFT_FILE, backFile: 'x' }),
    ).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(CommandError);
    expect(fake.requests).toHaveLength(0);
  });

  it('refuses a locale the site does not have', async () => {
    const { fake, run } = setup();
    await expect(
      run((client) => save(client, { id: 'a1', locale: 'de', file: DRAFT_FILE })),
    ).rejects.toBeInstanceOf(CommandError);
    expect(fake.requests).toHaveLength(0);
  });

  it('lets other api errors through as api errors', async () => {
    const { run } = setup(jsonResponse(article()), problemResponse(400, 'VALIDATION_FAILED'));
    await expect(
      run((client) => save(client, { id: 'a1', locale: 'ko', file: DRAFT_FILE })),
    ).rejects.toMatchObject({ status: 400, code: 'VALIDATION_FAILED' });
  });
});

describe('save and the Vietnamese revision', () => {
  const WITH_REVISION =
    '---\ntitle: T\nslug:\ndescription: D\nrevision: 7\nviRevision: 2\n---\nHello\n';

  it('sends the viRevision of the file, not the current one, and does not warn', async () => {
    const { fake, run } = setup(jsonResponse(article()), jsonResponse(article()));
    const result = await run((client) =>
      save(client, { id: 'a1', locale: 'ko', file: WITH_REVISION }),
    );
    const sent = JSON.parse(fake.requests[1]?.body ?? '{}') as Record<string, unknown>;
    expect(sent['seenViRevision']).toBe(2);
    expect(result.note).toBeUndefined();
  });

  it('falls back to the current viRevision and warns when the file has none', async () => {
    const { fake, run } = setup(jsonResponse(article()), jsonResponse(article()));
    const result = await run((client) =>
      save(client, { id: 'a1', locale: 'ko', file: DRAFT_FILE }),
    );
    const sent = JSON.parse(fake.requests[1]?.body ?? '{}') as Record<string, unknown>;
    expect(sent['seenViRevision']).toBe(4);
    expect(result.note).toContain('viRevision');
  });

  it('refuses the field in a Vietnamese file, with its line, and sends nothing', async () => {
    const { fake, run } = setup();
    const error = await run((client) =>
      save(client, { id: 'a1', locale: 'vi', file: WITH_REVISION }),
    ).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(CommandError);
    expect((error as CommandError).message).toContain('line 6');
    expect(fake.requests).toHaveLength(0);
  });

  it('refuses a bad value with its line, and sends nothing', async () => {
    const { fake, run } = setup();
    const file = '---\ntitle: T\nslug:\ndescription: D\nviRevision: x\n---\n';
    const error = await run((client) => save(client, { id: 'a1', locale: 'ko', file })).catch(
      (caught: unknown) => caught,
    );
    expect((error as CommandError).message).toContain('line 5');
    expect(fake.requests).toHaveLength(0);
  });

  it('puts the stored body back unchanged when show output is saved as it is', async () => {
    const stored = article();
    const shown = await setup(jsonResponse(stored)).run((client) =>
      show(client, { id: 'a1', locale: 'ko' }),
    );
    const { fake, run } = setup(jsonResponse(stored), jsonResponse(stored));
    const result = await run((client) => save(client, { id: 'a1', locale: 'ko', file: shown.out }));
    const sent = JSON.parse(fake.requests[1]?.body ?? '{}') as Record<string, unknown>;
    expect(sent['body']).toEqual(stored.translations[1]?.body);
    expect(sent).toMatchObject({
      title: 'Thuê xe',
      slug: 'thue-xe',
      baseRevision: 7,
      seenViRevision: 4,
    });
    expect(result.note).toBeUndefined();
  });

  it('cleans the back translation text and refuses one that is too long', async () => {
    const { fake, run } = setup(jsonResponse(article()), jsonResponse(article()));
    await run((client) =>
      save(client, { id: 'a1', locale: 'ko', file: DRAFT_FILE, backFile: '\uFEFFa\r\nb\r\n' }),
    );
    const sent = JSON.parse(fake.requests[1]?.body ?? '{}') as Record<string, unknown>;
    expect(sent['backTranslation']).toBe('a\nb\n');

    const none = setup();
    await expect(
      none.run((client) =>
        save(client, {
          id: 'a1',
          locale: 'ko',
          file: DRAFT_FILE,
          backFile: 'x'.repeat(BACK_TRANSLATION_MAX + 1),
        }),
      ),
    ).rejects.toBeInstanceOf(CommandError);
    expect(none.fake.requests).toHaveLength(0);
  });
});

describe('save and the revision it was read at', () => {
  const head = '---\ntitle: T\nslug:\ndescription: D\n';

  it('sends the revision of the file, not the current one, and the api 409 stops it', async () => {
    // The server moved on to 9 after show; the file says 7.
    const moved = article({ translations: [translation('vi', 4), translation('ko', 9)] });
    const { fake, run } = setup(jsonResponse(moved), problemResponse(409, 'ARTICLE_CHANGED'));
    const file = head + 'revision: 7\nviRevision: 4\n---\nHi\n';
    await expect(
      run((client) => save(client, { id: 'a1', locale: 'ko', file })),
    ).rejects.toMatchObject({
      message: ARTICLE_CHANGED_MESSAGE,
    });
    const sent = JSON.parse(fake.requests[1]?.body ?? '{}') as Record<string, unknown>;
    expect(sent['baseRevision']).toBe(7);
    expect(fake.requests.map((request) => request.method)).toEqual(['GET', 'PUT']);
  });

  it('sends a null base for revision new, without a warning', async () => {
    const { fake, run } = setup(
      jsonResponse(article({ translations: [] })),
      jsonResponse(article()),
    );
    const file = head + 'revision: new\nviRevision: 4\n---\nHi\n';
    const result = await run((client) => save(client, { id: 'a1', locale: 'ko', file }));
    const sent = JSON.parse(fake.requests[1]?.body ?? '{}') as Record<string, unknown>;
    expect(sent['baseRevision']).toBeNull();
    expect(result.note).toBeUndefined();
  });

  it('falls back to the current revision and warns when the line is missing', async () => {
    const { fake, run } = setup(jsonResponse(article()), jsonResponse(article()));
    const file = head + 'viRevision: 4\n---\nHi\n';
    const result = await run((client) => save(client, { id: 'a1', locale: 'ko', file }));
    const sent = JSON.parse(fake.requests[1]?.body ?? '{}') as Record<string, unknown>;
    expect(sent['baseRevision']).toBe(7);
    expect(result.note).toContain('revision line');
  });

  it('refuses a bad value with its line, and sends nothing', async () => {
    const { fake, run } = setup();
    const file = head + 'revision: soon\n---\nHi\n';
    const error = await run((client) => save(client, { id: 'a1', locale: 'ko', file })).catch(
      (caught: unknown) => caught,
    );
    expect((error as CommandError).message).toContain('line 5');
    expect(fake.requests).toHaveLength(0);
  });

  it('lets create-guide read a file that show printed', async () => {
    const { fake, run } = setup(jsonResponse(article({ id: 'n1' }), 201));
    const file = head + 'revision: new\nviRevision: 4\n---\nHi\n';
    await run((client) => createGuide(client, { locale: 'ko', file }));
    expect(fake.requests).toHaveLength(1);
  });
});

describe('show', () => {
  it('prints a draft file that save accepts', async () => {
    const { run } = setup(jsonResponse(article()));
    const result = await run((client) => show(client, { id: 'a1', locale: 'ko' }));
    expect(result.out).toBe(
      '---\ntitle: Thuê xe\nslug: thue-xe\ndescription: Mô tả\nrevision: 7\nviRevision: 4\n---\nXin chào\n',
    );
    expect(result.note).toBeDefined();
  });

  it('writes the revision of a Vietnamese tab too', async () => {
    const { run } = setup(jsonResponse(article()));
    const result = await run((client) => show(client, { id: 'a1', locale: 'vi' }));
    expect(result.out).toContain('revision: 4\n');
  });

  it('does not write viRevision for the Vietnamese tab', async () => {
    const { run } = setup(jsonResponse(article()));
    const result = await run((client) => show(client, { id: 'a1', locale: 'vi' }));
    expect(result.out).not.toContain('viRevision');
  });

  it('prints an empty draft for a tab that does not exist yet', async () => {
    const { run } = setup(jsonResponse(article({ translations: [] })));
    const result = await run((client) => show(client, { id: 'a1', locale: 'fr' }));
    expect(result.out).toBe(
      '---\ntitle:\nslug:\ndescription:\nrevision: new\nviRevision: 4\n---\n',
    );
  });

  it('refuses a tab whose stored body cannot be read', async () => {
    const broken = { ...translation('ko', 1), body: null };
    const { run } = setup(jsonResponse(article({ translations: [broken] })));
    await expect(run((client) => show(client, { id: 'a1', locale: 'ko' }))).rejects.toBeInstanceOf(
      CommandError,
    );
  });
});

describe('createGuide', () => {
  it('creates a guide with the tab and prints the new id', async () => {
    const { fake, run } = setup(jsonResponse(article({ id: 'new1' }), 201));
    const result = await run((client) => createGuide(client, { locale: 'en', file: DRAFT_FILE }));
    const request = fake.requests[0];
    expect(request?.method).toBe('POST');
    expect(request?.url).toBe('https://api.test/api/v1/articles');
    const sent = JSON.parse(request?.body ?? '{}') as Record<string, unknown>;
    expect(sent).toMatchObject({
      target: { kind: 'GUIDE' },
      locale: 'en',
      draft: { slug: 'rent-a-bike' },
    });
    expect(result.out).toContain('new1');
  });

  it('sends nothing when the Markdown is wrong', async () => {
    const { fake, run } = setup();
    await expect(
      run((client) =>
        createGuide(client, { locale: 'en', file: '---\ntitle:\nslug:\ndescription:\n---\n```\n' }),
      ),
    ).rejects.toBeInstanceOf(CommandError);
    expect(fake.requests).toHaveLength(0);
  });
});

describe('whoami and list', () => {
  it('prints the name and the role', async () => {
    const { run } = setup(
      jsonResponse({ id: 'u1', username: 'writer', displayName: 'The Writer', role: 'WRITER' }),
    );
    const result = await run((client) => whoami(client));
    expect(result.out).toContain('The Writer');
    expect(result.out).toContain('WRITER');
  });

  it('prints one line per article with its target, title and tab states', async () => {
    const { run } = setup(
      jsonResponse({
        data: [
          {
            id: 'a1',
            target: { kind: 'PAGE', page: 'FAQ' },
            modelName: null,
            title: 'Questions',
            tabs: [
              { locale: 'vi', status: 'PUBLISHED', stale: false },
              { locale: 'ko', status: 'DRAFT', stale: true },
            ],
            updatedAt: NOW,
          },
          {
            id: 'a2',
            target: { kind: 'MODEL', modelId: 'm1' },
            modelName: 'Vision',
            title: '',
            tabs: [],
            updatedAt: NOW,
          },
        ],
      }),
    );
    const lines = (await run((client) => list(client))).out.split('\n');
    expect(lines[0]).toBe('a1\tPAGE:FAQ\tQuestions\tvi=PUBLISHED ko=DRAFT(stale)');
    expect(lines[1]).toBe('a2\tMODEL:Vision\t\t');
  });
});

describe('values', () => {
  it('prints every key with its value and the model name', async () => {
    const days = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].map((day) => ({
      day,
      closed: false,
      opensAt: '08:00',
      closesAt: '20:00',
    }));
    const { fake, run } = setup(
      jsonResponse({
        data: [
          {
            ref: { key: 'MODEL_DAY', modelId: 'm1' },
            value: { type: 'VND', amount: 150000 },
            modelName: 'Vision',
          },
          {
            ref: { key: 'DELIVERY_FREE_DISTANCE', modelId: null },
            value: { type: 'DISTANCE', meters: 3000 },
            modelName: null,
          },
          {
            ref: { key: 'OPENING_HOURS', modelId: null },
            value: { type: 'OPENING_HOURS', hours: days },
            modelName: null,
          },
        ],
      }),
    );
    const out = (await run((client) => values(client))).out;
    expect(fake.requests[0]?.url).toBe('https://api.test/api/v1/articles/shop-values');
    expect(out).toContain('{{MODEL_DAY:m1}}');
    expect(out).toContain('Vision');
    expect(out).toContain('150000');
    expect(out).toContain('{{DELIVERY_FREE_DISTANCE}}');
    expect(out).toContain('3000');
    expect(out).toContain('{{OPENING_HOURS}}');
  });
});
