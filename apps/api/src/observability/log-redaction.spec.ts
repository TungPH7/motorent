import { Controller, Get, Param, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { LoggerModule } from 'nestjs-pino';
import { createServer, type Server } from 'node:http';
import { Writable } from 'node:stream';
import pino from 'pino';
import pinoHttp from 'pino-http';
import request from 'supertest';
import {
  LOG_REDACT_PATHS,
  REDACTED_SEGMENT,
  redactRequestUrl,
  serializeRequest,
} from './log-redaction';
import { createPinoHttpOptions } from './logging.module';

const SECRET = 'session-secret-value';

/** One request through pino-http with our redaction; returns what was logged. */
async function logOneRequest(path = '/', authorization = SECRET): Promise<string> {
  const lines: string[] = [];
  const sink = new Writable({
    write(chunk: Buffer, _encoding, done) {
      lines.push(chunk.toString());
      done();
    },
  });
  const middleware = pinoHttp({
    logger: pino({ redact: LOG_REDACT_PATHS }, sink),
    serializers: { req: serializeRequest },
  });
  const server: Server = createServer((req, res) => {
    middleware(req, res);
    res.setHeader('Set-Cookie', [`mr_at=${SECRET}; HttpOnly`, `mr_rt=${SECRET}; HttpOnly`]);
    res.end('ok');
  });
  await request(server)
    .get(path)
    .set('Cookie', `mr_rt=${SECRET}`)
    .set('Authorization', authorization);
  return lines.join('\n');
}

describe('log redaction', () => {
  it('keeps session tokens out of the request and response logs', async () => {
    const logged = await logOneRequest();
    expect(logged).toContain('"statusCode":200');
    expect(logged).not.toContain(SECRET);
  });

  it('keeps a writer API token out of the log of a bearer request', async () => {
    const token = 'mrw_secret-writer-token-value';
    const logged = await logOneRequest('/', `Bearer ${token}`);
    expect(logged).toContain('"statusCode":200');
    expect(logged).not.toContain(token);
  });
});

describe('preview token in the request url', () => {
  const TOKEN = 'abc123.def456_signed-token';

  it('replaces the token segment and keeps the rest of the path', () => {
    expect(redactRequestUrl(`/api/v1/public/article-previews/${TOKEN}`)).toBe(
      `/api/v1/public/article-previews/${REDACTED_SEGMENT}`,
    );
    expect(redactRequestUrl(`/api/v1/public/article-previews/${TOKEN}?x=1`)).toBe(
      `/api/v1/public/article-previews/${REDACTED_SEGMENT}?x=1`,
    );
  });

  it('leaves other urls alone', () => {
    expect(redactRequestUrl('/api/v1/public/articles?kind=GUIDE')).toBe(
      '/api/v1/public/articles?kind=GUIDE',
    );
  });

  it('reads only the path: a query that names the segment changes nothing', () => {
    expect(redactRequestUrl('/api/v1/public/articles?ref=article-previews')).toBe(
      '/api/v1/public/articles?ref=article-previews',
    );
  });

  it.each([
    [
      'an encoded letter',
      `/api/v1/public/%61rticle-previews/${TOKEN}`,
      `/api/v1/public/article-previews/${REDACTED_SEGMENT}`,
    ],
    [
      'an encoded letter and a query naming the segment',
      `/api/v1/public/%61rticle-previews/${TOKEN}?q=article-previews`,
      `/api/v1/public/article-previews/${REDACTED_SEGMENT}?q=article-previews`,
    ],
    [
      'a doubly encoded letter',
      `/api/v1/public/%2561rticle-previews/${TOKEN}`,
      `/api/v1/public/article-previews/${REDACTED_SEGMENT}`,
    ],
    [
      'a malformed escape before the segment',
      `/api/v1/%E0%A4%A/article-previews/${TOKEN}`,
      `/api/v1/%E0%A4%A/article-previews/${REDACTED_SEGMENT}`,
    ],
  ])('replaces the token when the segment is spelled with %s', (_name, url, expected) => {
    expect(redactRequestUrl(url)).toBe(expected);
  });

  it('treats a request as a preview one when a malformed escape sits in another segment', () => {
    const serialized = serializeRequest({
      url: `/api/v1/%E0%A4%A/%61rticle-previews/${TOKEN}`,
      params: {},
    });
    expect(serialized.url).toBe(`/api/v1/%E0%A4%A/article-previews/${REDACTED_SEGMENT}`);
    expect(serialized.params).toEqual({ redacted: true });
  });

  it('keeps the token out of the logged request', async () => {
    const logged = await logOneRequest(`/api/v1/public/article-previews/${TOKEN}`);
    expect(logged).toContain('"statusCode":200');
    expect(logged).toContain(REDACTED_SEGMENT);
    expect(logged).not.toContain(TOKEN);
  });
});

describe('request logs through a Nest app (as nestjs-pino mounts pino-http)', () => {
  const TOKEN = 'abc123.def456_signed-token';

  @Controller('v1/public')
  class PreviewController {
    @Get('article-previews/:token')
    preview(@Param('token') token: string): { token: string } {
      return { token };
    }

    @Get('articles')
    list(): { data: string[] } {
      return { data: [] };
    }
  }

  let app: INestApplication;
  const server = (): Server => app.getHttpServer() as Server;
  const lines: string[] = [];

  beforeAll(async () => {
    const sink = new Writable({
      write(chunk: Buffer, _encoding, done) {
        lines.push(chunk.toString());
        done();
      },
    });
    const moduleRef = await Test.createTestingModule({
      imports: [LoggerModule.forRoot({ pinoHttp: [createPinoHttpOptions('info', false), sink] })],
      controllers: [PreviewController],
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    lines.length = 0;
  });

  it.each([
    ['lower-case', `/api/v1/public/article-previews/${TOKEN}`],
    ['upper-case', `/API/V1/PUBLIC/ARTICLE-PREVIEWS/${TOKEN}`],
    ['with a query', `/api/v1/public/article-previews/${TOKEN}?x=1`],
  ])('keeps the token out of every log line (%s path)', async (_name, path) => {
    const res = await request(server()).get(path);
    expect(res.status).toBe(200);
    const logged = lines.join('\n');
    expect(logged).toContain('"statusCode":200');
    expect(logged).toContain(REDACTED_SEGMENT);
    expect(logged).not.toContain(TOKEN);
  });

  it('logs the params of a preview request as an object without the path', async () => {
    await request(server()).get(`/api/v1/public/article-previews/${TOKEN}`);
    const entry = JSON.parse(lines[lines.length - 1] ?? '{}') as { req: { params: unknown } };
    expect(entry.req.params).toEqual({ redacted: true });
  });

  it.each([
    ['an encoded hyphen', `/api/v1/public/article%2Dpreviews/${TOKEN}`],
    ['a doubled slash', `/api/v1/public/article-previews//${TOKEN}`],
    ['a dot segment', `/api/v1/public/./article-previews/${TOKEN}`],
    [
      'an encoded letter and a query naming the segment',
      `/api/v1/public/%61rticle-previews/${TOKEN}?q=article-previews`,
    ],
    ['a doubly encoded letter', `/api/v1/public/%2561rticle-previews/${TOKEN}`],
  ])(
    'keeps the token out of the log for a target Express does not route (%s)',
    async (_n, path) => {
      // Express answers 404 for these, but the target and the decoded params are still logged.
      await request(server()).get(path);
      const logged = lines.join('\n');
      expect(logged).toContain('"msg":"request completed"');
      expect(logged).not.toContain(TOKEN);
    },
  );

  it('still logs the remote address, port, params and query of a normal request', async () => {
    await request(server()).get('/api/v1/public/articles?kind=GUIDE');
    const entry = JSON.parse(lines[lines.length - 1] ?? '{}') as {
      req: Record<string, unknown>;
    };
    expect(entry.req.url).toBe('/api/v1/public/articles?kind=GUIDE');
    expect(entry.req.remoteAddress).toEqual(expect.any(String));
    expect(entry.req.remotePort).toEqual(expect.any(Number));
    expect(entry.req.query).toEqual({ kind: 'GUIDE' });
    expect(entry.req.params).toBeDefined();
  });

  it('logs a normal request whose query names the preview segment as it came', async () => {
    await request(server()).get('/api/v1/public/articles?ref=article-previews');
    const entry = JSON.parse(lines[lines.length - 1] ?? '{}') as {
      req: Record<string, unknown>;
    };
    expect(entry.req.url).toBe('/api/v1/public/articles?ref=article-previews');
    expect(entry.req.params).not.toEqual({ redacted: true });
  });
});
