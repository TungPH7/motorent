import { describe, expect, it } from 'vitest';
import { sessionUserSchema } from '@motorent/contracts/auth';
import { ApiError, createApiClient } from './api-client.js';
import { jsonResponse, problemResponse, recordingFetch } from './testing/fake-fetch.js';

const TOKEN = 'mrw_secret_value';
const schema = sessionUserSchema;
const USER = { id: 'u1', username: 'writer', displayName: 'Writer', role: 'WRITER' };

function clientWith(...responses: Response[]) {
  const fake = recordingFetch(responses);
  return {
    fake,
    client: createApiClient({ baseUrl: 'https://api.test/', token: TOKEN, fetch: fake.fetch }),
  };
}

describe('createApiClient', () => {
  it('sends the token on a read, without the csrf header', async () => {
    const { fake, client } = clientWith(jsonResponse(USER));
    await expect(client.get('/auth/me', schema)).resolves.toEqual(USER);
    const [request] = fake.requests;
    expect(request?.url).toBe('https://api.test/api/v1/auth/me');
    expect(request?.method).toBe('GET');
    expect(request?.headers['authorization']).toBe(`Bearer ${TOKEN}`);
    expect(request?.headers['x-csrf-guard']).toBeUndefined();
  });

  it('adds the csrf header and a JSON body to a PUT', async () => {
    const { fake, client } = clientWith(jsonResponse(USER));
    await client.send('PUT', '/articles/a1/translations/vi', { title: 'x' }, schema);
    const [request] = fake.requests;
    expect(request?.method).toBe('PUT');
    expect(request?.headers['authorization']).toBe('Bearer mrw_secret_value');
    expect(request?.headers['x-csrf-guard']).toBe('1');
    expect(request?.headers['content-type']).toBe('application/json');
    expect(request?.body).toBe('{"title":"x"}');
  });

  it('turns a problem+json answer into an ApiError with its code', async () => {
    const { client } = clientWith(problemResponse(409, 'ARTICLE_CHANGED'));
    const error = await client.send('PUT', '/x', {}, schema).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 409, code: 'ARTICLE_CHANGED' });
  });

  it('gives an ApiError a code even when the answer is not problem+json', async () => {
    const { client } = clientWith(new Response('<html>', { status: 502 }));
    await expect(client.get('/x', schema)).rejects.toMatchObject({ status: 502, code: 'UNKNOWN' });
  });

  it('refuses an answer that does not match the schema', async () => {
    const { client } = clientWith(jsonResponse({ id: 1 }));
    await expect(client.get('/x', schema)).rejects.toThrow('Unexpected answer');
  });

  it('never puts the token in an error message', async () => {
    const failing = createApiClient({
      baseUrl: 'https://api.test',
      token: TOKEN,
      fetch: () => Promise.reject(new Error(`boom ${TOKEN}`)),
    });
    const error = await failing.get('/x', schema).catch((caught: unknown) => caught);
    expect(String(error instanceof Error ? error.message : error)).not.toContain(TOKEN);
  });
});
