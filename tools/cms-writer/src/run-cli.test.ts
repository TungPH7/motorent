import { describe, expect, it } from 'vitest';
import { runCli, type CliDeps } from './run-cli.js';
import { jsonResponse, problemResponse, recordingFetch } from './testing/fake-fetch.js';

const TOKEN = 'mrw_top_secret';

function deps(responses: Response[] = [], files: Record<string, string> = {}) {
  const fake = recordingFetch(responses);
  const out: string[] = [];
  const err: string[] = [];
  const value: CliDeps = {
    env: { MOTORENT_API_URL: 'https://api.test', MOTORENT_API_TOKEN: TOKEN },
    fetch: fake.fetch,
    readFile: (path) => {
      const text = files[path];
      if (text === undefined) throw new Error(`no such file ${path}`);
      return text;
    },
    stdout: (text) => out.push(text),
    stderr: (text) => err.push(text),
  };
  return { value, fake, out, err };
}

describe('runCli', () => {
  it('exits 2 and names the missing variable, before any request', async () => {
    const { value, fake, err } = deps();
    value.env = { MOTORENT_API_URL: 'https://api.test' };
    expect(await runCli(['whoami'], value)).toBe(2);
    expect(err.join('')).toContain('MOTORENT_API_TOKEN');
    expect(fake.requests).toHaveLength(0);
  });

  it('exits 2 with usage for an unknown command or missing arguments', async () => {
    for (const argv of [[], ['dance'], ['save', 'a1'], ['show', 'a1']]) {
      const { value, err } = deps();
      expect(await runCli(argv, value)).toBe(2);
      expect(err.join('')).toContain('Usage');
    }
  });

  it('prints the result of a command and exits 0', async () => {
    const { value, out } = deps([
      jsonResponse({ id: 'u1', username: 'w', displayName: 'Writer', role: 'WRITER' }),
    ]);
    expect(await runCli(['whoami'], value)).toBe(0);
    expect(out.join('')).toContain('Writer');
  });

  it('prints the note of show to stderr, not into the file text', async () => {
    const tab = {
      locale: 'vi',
      title: 'T',
      slug: '',
      description: 'D',
      body: { type: 'doc', content: [] },
      revision: 1,
      backTranslation: null,
      backTranslationRevision: null,
      status: 'DRAFT',
      stale: false,
      live: null,
      updatedAt: '2026-12-24T01:00:00.000Z',
      updatedBy: { id: 'u1', displayName: 'W' },
    };
    const { value, out, err } = deps([
      jsonResponse({
        id: 'a1',
        target: { kind: 'GUIDE' },
        modelName: null,
        guide: { topic: null, authorName: '' },
        viRevision: 1,
        translations: [tab],
        createdAt: '2026-12-24T01:00:00.000Z',
      }),
    ]);
    expect(await runCli(['show', 'a1', 'vi'], value)).toBe(0);
    expect(out.join('')).toBe('---\ntitle: T\nslug:\ndescription: D\nrevision: 1\n---\n');
    expect(err.join('')).not.toBe('');
  });

  it('reads the files of save and --back, and exits 1 on a conflict', async () => {
    const { value, fake, err } = deps(
      [
        jsonResponse({
          id: 'a1',
          target: { kind: 'GUIDE' },
          modelName: null,
          guide: { topic: null, authorName: '' },
          viRevision: 1,
          translations: [],
          createdAt: '2026-12-24T01:00:00.000Z',
        }),
        problemResponse(409, 'ARTICLE_CHANGED'),
      ],
      { 'd.md': '---\ntitle: T\nslug:\ndescription: D\n---\nHi\n', 'b.md': 'Chào\n' },
    );
    expect(await runCli(['save', 'a1', 'ko', 'd.md', '--back', 'b.md'], value)).toBe(1);
    expect(err.join('')).toContain('Bài đã bị sửa');
    expect(JSON.parse(fake.requests[1]?.body ?? '{}')).toMatchObject({ backTranslation: 'Chào\n' });
  });

  it('exits 1 when a file cannot be read', async () => {
    const { value, err } = deps();
    expect(await runCli(['save', 'a1', 'ko', 'nope.md'], value)).toBe(1);
    expect(err.join('')).toContain('nope.md');
  });

  it('scrubs the token from the field messages of an api error', async () => {
    const echoing = deps([
      new Response(
        JSON.stringify({
          type: 'about:blank',
          title: 'x',
          status: 400,
          code: 'VALIDATION_FAILED',
          errors: [{ field: 'title', message: `bad ${TOKEN} here` }],
        }),
        { status: 400, headers: { 'content-type': 'application/problem+json' } },
      ),
    ]);
    expect(await runCli(['list'], echoing.value)).toBe(1);
    expect(echoing.err.join('')).toContain('[token]');
    expect(echoing.out.join('') + echoing.err.join('')).not.toContain(TOKEN);
  });

  it('exits 2 and names MOTORENT_API_URL for a clear-text remote address', async () => {
    const { value, fake, err } = deps();
    value.env = { MOTORENT_API_URL: 'http://api.example.com', MOTORENT_API_TOKEN: TOKEN };
    expect(await runCli(['whoami'], value)).toBe(2);
    expect(err.join('')).toContain('MOTORENT_API_URL');
    expect(fake.requests).toHaveLength(0);
  });

  it('exits 2 for a mistyped token, names the variable and never echoes the value', async () => {
    const { value, fake, out, err } = deps();
    value.env = { MOTORENT_API_URL: 'https://api.test', MOTORENT_API_TOKEN: '"mrw_secret value"' };
    expect(await runCli(['whoami'], value)).toBe(2);
    expect(err.join('')).toContain('MOTORENT_API_TOKEN');
    expect(err.join('')).toContain('mistyped');
    expect(out.join('') + err.join('')).not.toContain('secret value');
    expect(fake.requests).toHaveLength(0);
  });

  it('never prints the token, even for an api failure', async () => {
    const { value, out, err } = deps([problemResponse(401, 'AUTH_REQUIRED')]);
    expect(await runCli(['list'], value)).toBe(1);
    expect(err.join('')).toContain('AUTH_REQUIRED');
    expect(out.join('') + err.join('')).not.toContain(TOKEN);
  });
});
