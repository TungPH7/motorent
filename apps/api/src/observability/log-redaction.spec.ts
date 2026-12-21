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

const SECRET = 'session-secret-value';

/** One request through pino-http with our redaction; returns what was logged. */
async function logOneRequest(path = '/'): Promise<string> {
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
  await request(server).get(path).set('Cookie', `mr_rt=${SECRET}`).set('Authorization', SECRET);
  return lines.join('\n');
}

describe('log redaction', () => {
  it('keeps session tokens out of the request and response logs', async () => {
    const logged = await logOneRequest();
    expect(logged).toContain('"statusCode":200');
    expect(logged).not.toContain(SECRET);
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

  it('keeps the token out of the logged request', async () => {
    const logged = await logOneRequest(`/api/v1/public/article-previews/${TOKEN}`);
    expect(logged).toContain('"statusCode":200');
    expect(logged).toContain(REDACTED_SEGMENT);
    expect(logged).not.toContain(TOKEN);
  });
});
